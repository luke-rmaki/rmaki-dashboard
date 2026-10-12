import { createHash, randomUUID } from 'node:crypto';
import type { Diagnostics } from '../diagnostics';
import type { GatewayEvent } from '../hermes/gateway';
import type { NotificationService, NotificationTrigger } from './service';

export type NotificationSource = {
	evaluate(now: Date): Promise<NotificationTrigger[]>;
};

type CalendarReader = {
	get_events(range: { start: Date; end: Date }): Promise<{
		events: Array<{ id: string; calendar_id: string; start: string; all_day: boolean }>;
	}>;
};

type OperationalReader = {
	list_reminder_operations(): Array<{
		id: string;
		operation: string;
		thing_id: string | null;
		payload: unknown;
		updated_at: Date;
	}>;
	list_sync_failures(): Array<{ id: string; updated_at: Date }>;
};

export class CalendarNotificationSource implements NotificationSource {
	constructor(
		private readonly calendar: CalendarReader,
		private readonly lookahead_minutes = 60
	) {}

	async evaluate(now: Date): Promise<NotificationTrigger[]> {
		const end = new Date(now.getTime() + this.lookahead_minutes * 60_000);
		const result = await this.calendar.get_events({ start: now, end });
		return result.events
			.filter((event) => {
				const start = event_start(event.start, event.all_day);
				return start >= now && start <= end;
			})
			.map((event) => ({
				id: `calendar:${event.calendar_id}:${event.id}:${event.start}`,
				category: 'calendar',
				route: '/calendar'
			}));
	}
}

export class OperationalNotificationSource implements NotificationSource {
	constructor(
		private readonly operations: OperationalReader,
		private readonly persistent_failure_minutes = 15,
		private readonly reminder_grace_minutes = 60
	) {}

	async evaluate(now: Date): Promise<NotificationTrigger[]> {
		const triggers: NotificationTrigger[] = [];
		const latest_by_task = new Map<
			string,
			ReturnType<OperationalReader['list_reminder_operations']>[number]
		>();
		for (const operation of this.operations.list_reminder_operations()) {
			if (!operation.thing_id) continue;
			const current = latest_by_task.get(operation.thing_id);
			if (!current || operation.updated_at > current.updated_at) {
				latest_by_task.set(operation.thing_id, operation);
			}
		}
		const oldest_reminder = now.getTime() - this.reminder_grace_minutes * 60_000;
		for (const [thing_id, operation] of latest_by_task) {
			if (operation.operation !== 'set_reminder') continue;
			const date = reminder_date(operation.payload);
			if (!date || date.getTime() < oldest_reminder || date > now) continue;
			triggers.push({
				id: `twos:${thing_id}:${date.toISOString()}`,
				category: 'twos',
				route: '/twos'
			});
		}

		const failure_cutoff = now.getTime() - this.persistent_failure_minutes * 60_000;
		for (const operation of this.operations.list_sync_failures()) {
			if (operation.updated_at.getTime() > failure_cutoff) continue;
			triggers.push({
				id: `sync-failure:${operation.id}:${operation.updated_at.toISOString()}`,
				category: 'sync_failures',
				route: '/settings'
			});
		}
		return triggers;
	}
}

export class NotificationScheduler {
	constructor(
		private readonly sources: NotificationSource[],
		private readonly notifications: Pick<NotificationService, 'deliver'>,
		private readonly now: () => Date = () => new Date(),
		private readonly diagnostics?: Diagnostics
	) {}

	async run_once(): Promise<{ triggers: number; sent: number; skipped: number; failed: number }> {
		const correlation_id = randomUUID();
		const result = { triggers: 0, sent: 0, skipped: 0, failed: 0 };
		const evaluations = await Promise.allSettled(
			this.sources.map((source) => source.evaluate(this.now()))
		);
		const source_failures = evaluations.filter(
			(evaluation) => evaluation.status === 'rejected'
		).length;
		for (const evaluation of evaluations) {
			if (evaluation.status === 'rejected') continue;
			for (const trigger of evaluation.value) {
				result.triggers += 1;
				const delivery = await this.notifications.deliver(trigger, correlation_id);
				result.sent += delivery.sent;
				result.skipped += delivery.skipped;
				result.failed += delivery.failed;
			}
		}
		this.diagnostics?.record(
			'notification.scheduler',
			{ ...result, source_failures },
			correlation_id
		);
		return result;
	}
}

export function hermes_notification_trigger(event: GatewayEvent): NotificationTrigger | undefined {
	if (event.type !== 'message.complete' && event.type !== 'request.opened') return undefined;
	if (event.type === 'message.complete' && event.payload.role === 'user') return undefined;
	const digest = createHash('sha256')
		.update(canonical_json({ type: event.type, payload: event.payload }))
		.digest('hex')
		.slice(0, 24);
	return { id: `hermes:${event.type}:${digest}`, category: 'hermes', route: '/' };
}

function event_start(value: string, all_day: boolean): Date {
	return new Date(all_day && !value.includes('T') ? `${value}T00:00:00` : value);
}

function reminder_date(payload: unknown): Date | undefined {
	if (!payload || typeof payload !== 'object' || !('date' in payload)) return undefined;
	const value = payload.date;
	if (typeof value !== 'string') return undefined;
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? undefined : date;
}

function canonical_json(value: unknown): string {
	if (Array.isArray(value)) return `[${value.map(canonical_json).join(',')}]`;
	if (value && typeof value === 'object') {
		return `{${Object.entries(value)
			.sort(([left], [right]) => left.localeCompare(right))
			.map(([key, entry]) => `${JSON.stringify(key)}:${canonical_json(entry)}`)
			.join(',')}}`;
	}
	return JSON.stringify(value);
}
