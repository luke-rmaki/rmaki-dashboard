import { describe, expect, it, vi } from 'vitest';
import {
	CalendarNotificationSource,
	NotificationScheduler,
	OperationalNotificationSource,
	hermes_notification_trigger
} from './scheduler';

const now = new Date('2026-10-09T12:00:00Z');

describe('notification scheduler', () => {
	it('selects only upcoming Calendar events inside the bounded window', async () => {
		const get_events = vi.fn().mockResolvedValue({
			events: [
				{ id: 'soon', calendar_id: 'family', start: '2026-10-09T12:30:00Z', all_day: false },
				{ id: 'later', calendar_id: 'family', start: '2026-10-09T14:00:00Z', all_day: false }
			]
		});
		const source = new CalendarNotificationSource({ get_events }, 60);

		expect(await source.evaluate(now)).toEqual([
			{
				id: 'calendar:family:soon:2026-10-09T12:30:00Z',
				category: 'calendar',
				route: '/calendar'
			}
		]);
		expect(get_events).toHaveBeenCalledWith({
			start: now,
			end: new Date('2026-10-09T13:00:00Z')
		});
	});

	it('selects due local Twos reminders and persistent failed synchronization only', async () => {
		const source = new OperationalNotificationSource(
			{
				list_reminder_operations: () => [
					{
						id: 'set-old',
						operation: 'set_reminder',
						thing_id: 'task-1',
						payload: { date: '2026-10-09T11:50:00Z' },
						updated_at: new Date('2026-10-09T10:00:00Z')
					},
					{
						id: 'remove-new',
						operation: 'remove_reminder',
						thing_id: 'task-1',
						payload: {},
						updated_at: new Date('2026-10-09T11:00:00Z')
					},
					{
						id: 'set-due',
						operation: 'set_reminder',
						thing_id: 'task-2',
						payload: { date: '2026-10-09T12:00:00Z' },
						updated_at: new Date('2026-10-09T11:30:00Z')
					}
				],
				list_sync_failures: () => [
					{ id: 'recent', updated_at: new Date('2026-10-09T11:55:00Z') },
					{ id: 'persistent', updated_at: new Date('2026-10-09T11:30:00Z') }
				]
			},
			15
		);

		expect(await source.evaluate(now)).toEqual([
			{ id: 'twos:task-2:2026-10-09T12:00:00.000Z', category: 'twos', route: '/twos' },
			{
				id: 'sync-failure:persistent:2026-10-09T11:30:00.000Z',
				category: 'sync_failures',
				route: '/settings'
			}
		]);
	});

	it('runs every source and isolates a failed source', async () => {
		const deliver = vi.fn().mockResolvedValue({ sent: 1, skipped: 0, failed: 0 });
		const scheduler = new NotificationScheduler(
			[
				{ evaluate: vi.fn().mockRejectedValue(new Error('calendar unavailable')) },
				{
					evaluate: vi
						.fn()
						.mockResolvedValue([{ id: 'twos:task-2:due', category: 'twos', route: '/twos' }])
				}
			],
			{ deliver },
			() => now
		);

		expect(await scheduler.run_once()).toEqual({ triggers: 1, sent: 1, skipped: 0, failed: 0 });
		expect(deliver).toHaveBeenCalledTimes(1);
	});

	it('maps only Hermes completion and action-required events to generic triggers', () => {
		expect(
			hermes_notification_trigger({
				type: 'message.complete',
				payload: { session_id: 'session-1' }
			})
		).toMatchObject({ category: 'hermes', route: '/' });
		expect(
			hermes_notification_trigger({ type: 'request.opened', payload: { request_id: 'request-1' } })
		).toMatchObject({ category: 'hermes', route: '/' });
		expect(hermes_notification_trigger({ type: 'message.delta', payload: {} })).toBeUndefined();
	});
});
