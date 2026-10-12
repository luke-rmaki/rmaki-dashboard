import { describe, expect, it, vi } from 'vitest';
import { create_diagnostics } from './diagnostics';

describe('structured diagnostics', () => {
	it('adds a correlation id and permits only documented operational fields', () => {
		const write = vi.fn();
		const diagnostics = create_diagnostics(write, () => 'correlation-1');

		diagnostics.record('integration.refresh', {
			source: 'google_calendar',
			freshness: 'stale',
			outcome: 'fallback',
			item_count: 4,
			prompt: 'private household appointment',
			endpoint: 'https://push.example.test/private',
			access_token: 'secret-token'
		});

		expect(write).toHaveBeenCalledWith({
			event: 'integration.refresh',
			correlation_id: 'correlation-1',
			source: 'google_calendar',
			freshness: 'stale',
			outcome: 'fallback',
			item_count: 4
		});
		expect(JSON.stringify(write.mock.calls[0][0])).not.toContain('private');
		expect(JSON.stringify(write.mock.calls[0][0])).not.toContain('secret');
	});

	it('uses a supplied correlation id to connect scheduler and push outcome events', () => {
		const write = vi.fn();
		const diagnostics = create_diagnostics(write, () => 'generated-id');

		diagnostics.record(
			'notification.scheduler',
			{ triggers: 3, sent: 1, skipped: 1, failed: 1 },
			'run-7'
		);
		diagnostics.record(
			'notification.delivery',
			{ category: 'calendar', sent: 1, skipped: 0, failed: 0 },
			'run-7'
		);

		expect(write.mock.calls.map(([event]) => event.correlation_id)).toEqual(['run-7', 'run-7']);
	});

	it('does not retain unknown events or unsafe fields in string output', () => {
		const write = vi.fn();
		const diagnostics = create_diagnostics(write, () => 'correlation-2');

		diagnostics.record('unknown.event', {
			subscription_endpoint: 'https://push.example.test/opaque'
		});
		diagnostics.record('twos.mutation', {
			operation: 'update_task',
			outcome: 'conflict',
			duplicate: false,
			queue_depth: 2,
			payload: { text: 'personal task' },
			vapid_private_key: 'private-key'
		});

		expect(write).toHaveBeenCalledTimes(1);
		expect(write).toHaveBeenCalledWith({
			event: 'twos.mutation',
			correlation_id: 'correlation-2',
			operation: 'update_task',
			outcome: 'conflict',
			duplicate: false,
			queue_depth: 2
		});
	});
});
