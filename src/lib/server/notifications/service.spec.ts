import { describe, expect, it, vi } from 'vitest';
import {
	NotificationService,
	type NotificationPreferences,
	type NotificationRepository,
	type StoredPushSubscription
} from './service';

const all_preferences: NotificationPreferences = {
	hermes: true,
	calendar: true,
	twos: true,
	sync_failures: true
};

function create_repository() {
	const rows = new Map<string, StoredPushSubscription>();
	const delivered = new Set<string>();
	const repository: NotificationRepository = {
		upsert(input) {
			const existing = [...rows.values()].find((row) => row.endpoint === input.endpoint);
			const row: StoredPushSubscription = {
				id: existing?.id ?? 'device-1',
				...input,
				status: 'active',
				last_success_at: existing?.last_success_at,
				last_failure_at: existing?.last_failure_at,
				last_error_code: undefined
			};
			rows.set(row.id, row);
			return row;
		},
		get_by_id(id) {
			return rows.get(id);
		},
		list_active() {
			return [...rows.values()].filter((row) => row.status === 'active');
		},
		update_preferences(id, preferences) {
			const row = rows.get(id);
			if (!row) return undefined;
			const updated = { ...row, preferences };
			rows.set(id, updated);
			return updated;
		},
		disable(id, code) {
			const row = rows.get(id);
			if (!row) return;
			rows.set(id, { ...row, status: 'disabled', last_error_code: code });
		},
		record_success(id, at) {
			const row = rows.get(id);
			if (!row) return;
			rows.set(id, { ...row, last_success_at: at, last_error_code: undefined });
		},
		record_failure(id, at, code) {
			const row = rows.get(id);
			if (!row) return;
			rows.set(id, { ...row, last_failure_at: at, last_error_code: code });
		},
		has_delivered(trigger_id, subscription_id) {
			return delivered.has(`${trigger_id}:${subscription_id}`);
		},
		record_delivered(trigger_id, subscription_id) {
			delivered.add(`${trigger_id}:${subscription_id}`);
		}
	};
	return { repository, rows };
}

function subscription_input(overrides: Record<string, unknown> = {}) {
	return {
		permission: 'granted' as const,
		endpoint: 'https://push.example.test/subscription/opaque',
		p256dh: 'public-key-material',
		auth: 'auth-material',
		preferences: all_preferences,
		...overrides
	};
}

describe('NotificationService', () => {
	it('requires explicit granted permission before persisting a subscription', () => {
		const { repository, rows } = create_repository();
		const service = new NotificationService(repository, { send: vi.fn() });

		expect(() => service.subscribe(subscription_input({ permission: 'default' }))).toThrow(
			'Notification permission is required'
		);
		expect(rows.size).toBe(0);
	});

	it('returns per-device status without exposing endpoint or key material', () => {
		const { repository } = create_repository();
		const service = new NotificationService(repository, { send: vi.fn() });
		const status = service.subscribe(subscription_input());

		expect(status).toEqual({
			id: 'device-1',
			status: 'active',
			preferences: all_preferences,
			last_success_at: undefined,
			last_failure_at: undefined,
			last_error_code: undefined
		});
		expect(JSON.stringify(status)).not.toContain('push.example');
		expect(JSON.stringify(status)).not.toContain('key-material');
	});

	it('respects category opt-out, sends a minimal payload, and deduplicates a trigger', async () => {
		const { repository } = create_repository();
		const send = vi.fn().mockResolvedValue(undefined);
		const service = new NotificationService(
			repository,
			{ send },
			() => new Date('2026-10-09T12:00:00Z')
		);
		service.subscribe(subscription_input({ preferences: { ...all_preferences, calendar: false } }));

		await service.deliver({
			id: 'calendar:event-1:30m',
			category: 'calendar',
			title: 'Private event title must be ignored',
			body: 'Private event body must be ignored',
			route: '/calendar',
			extra: 'must not leave the server'
		});
		expect(send).not.toHaveBeenCalled();

		service.update_preferences('device-1', all_preferences);
		const trigger = {
			id: 'calendar:event-1:30m',
			category: 'calendar' as const,
			title: 'Private event title must be ignored',
			body: 'Private event body must be ignored',
			route: '/calendar' as const
		};
		await service.deliver(trigger);
		await service.deliver(trigger);

		expect(send).toHaveBeenCalledTimes(1);
		expect(JSON.parse(send.mock.calls[0][1])).toEqual({
			category: 'calendar',
			title: 'Calendar reminder',
			body: 'An event is coming up.',
			route: '/calendar',
			trigger_id: 'calendar:event-1:30m'
		});
	});

	it.each(['hermes', 'calendar', 'twos', 'sync_failures'] as const)(
		'never sends the disabled %s category',
		async (category) => {
			const { repository } = create_repository();
			const send = vi.fn().mockResolvedValue(undefined);
			const service = new NotificationService(repository, { send });
			service.subscribe(
				subscription_input({ preferences: { ...all_preferences, [category]: false } })
			);

			await service.deliver({
				id: `${category}:trigger`,
				category,
				route:
					category === 'hermes'
						? '/'
						: category === 'calendar'
							? '/calendar'
							: category === 'twos'
								? '/twos'
								: '/settings'
			});

			expect(send).not.toHaveBeenCalled();
		}
	);

	it('disables an invalid subscription and records retryable delivery failures', async () => {
		const invalid = create_repository();
		const terminal_error = Object.assign(new Error('gone'), { statusCode: 410 });
		const invalid_service = new NotificationService(invalid.repository, {
			send: vi.fn().mockRejectedValue(terminal_error)
		});
		invalid_service.subscribe(subscription_input());
		await invalid_service.deliver({
			id: 'hermes:run-1:complete',
			category: 'hermes',
			route: '/'
		});
		expect(invalid_service.get_status('device-1')).toMatchObject({
			status: 'disabled',
			last_error_code: 'subscription_invalid'
		});

		const retryable = create_repository();
		const retryable_service = new NotificationService(retryable.repository, {
			send: vi.fn().mockRejectedValue(new Error('network unavailable'))
		});
		retryable_service.subscribe(subscription_input());
		await retryable_service.deliver({
			id: 'twos:thing-1:due',
			category: 'twos',
			route: '/twos'
		});
		expect(retryable_service.get_status('device-1')).toMatchObject({
			status: 'active',
			last_error_code: 'delivery_failed'
		});
	});
});
