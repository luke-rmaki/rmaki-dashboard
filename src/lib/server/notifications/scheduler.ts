import { randomUUID } from 'node:crypto';
import type { Diagnostics } from '../diagnostics';
import { event_start } from './date-utils/event-start';
import { reminder_date } from './date-utils/reminder-date';
import type { NotificationService, NotificationTrigger } from './service';

export { hermes_notification_trigger } from './hermes-notification-trigger';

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
