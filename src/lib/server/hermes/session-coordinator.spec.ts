import { describe, expect, it, vi } from 'vitest';
import type { HermesBridge } from './bridge';
import type { GatewayEvent } from './gateway';
import { SessionCoordinator } from './session-coordinator';

function event(type: string, payload: Record<string, unknown>): GatewayEvent {
	return { type, payload };
}

describe('SessionCoordinator', () => {
	it('permits only one active run per session until a terminal event arrives', async () => {
		const bridge = {
			submit_prompt: vi.fn(async () => ({ accepted: true }))
		} as unknown as HermesBridge;
		const coordinator = new SessionCoordinator(bridge);

		await coordinator.submit_prompt('session-1', 'First');
		await expect(coordinator.submit_prompt('session-1', 'Second')).rejects.toThrow(/active/i);
		coordinator.handle_event(
			event('message.complete', { session_id: 'session-1', seq: 1, replay_epoch: 'epoch-1' })
		);
		await expect(coordinator.submit_prompt('session-1', 'Third')).resolves.toEqual({
			accepted: true
		});
	});

	it('blocks duplicate submission after an uncertain disconnect until recovery succeeds', async () => {
		const bridge = {
			submit_prompt: vi.fn().mockRejectedValueOnce(new Error('Hermes Gateway disconnected')),
			get_history: vi.fn(async () => ({ events: [] }))
		} as unknown as HermesBridge;
		const coordinator = new SessionCoordinator(bridge);

		await expect(coordinator.submit_prompt('session-1', 'Maybe sent')).rejects.toThrow(
			/disconnected/i
		);
		await expect(coordinator.submit_prompt('session-1', 'Do not duplicate')).rejects.toThrow(
			/uncertain/i
		);
		await coordinator.recover_session('session-1', 'epoch-2');
		expect(coordinator.is_uncertain('session-1')).toBe(true);
	});

	it('does not resubmit a prompt accepted immediately before disconnect', async () => {
		const bridge = {
			submit_prompt: vi.fn(async () => ({ accepted: true })),
			get_history: vi.fn(async () => ({ events: [] }))
		} as unknown as HermesBridge;
		const coordinator = new SessionCoordinator(bridge);

		await coordinator.submit_prompt('session-1', 'Accepted before disconnect');
		coordinator.handle_disconnect();

		await expect(coordinator.submit_prompt('session-1', 'Duplicate')).rejects.toThrow(/uncertain/i);
		expect(bridge.submit_prompt).toHaveBeenCalledTimes(1);
		await coordinator.recover_session('session-1', 'epoch-2');
		expect(bridge.get_history).toHaveBeenCalledTimes(1);
		expect(bridge.submit_prompt).toHaveBeenCalledTimes(1);
		expect(coordinator.is_uncertain('session-1')).toBe(true);
	});

	it('clears uncertainty only when authoritative recovery contains the original request id', async () => {
		const bridge = {
			submit_prompt: vi.fn(async () => ({ status: 'streaming', user_row_id: 17 })),
			get_history: vi.fn(async () => ({
				events: [],
				messages: [{ row_id: 17, role: 'user' }]
			}))
		} as unknown as HermesBridge;
		const coordinator = new SessionCoordinator(bridge);

		await coordinator.submit_prompt('session-1', 'Accepted before disconnect');
		coordinator.handle_disconnect();
		await coordinator.recover_session('session-1', 'epoch-2');

		expect(coordinator.is_uncertain('session-1')).toBe(false);
	});

	it('replays from the last sequence, detects gaps, and emits each event once', async () => {
		const replayed_event = event('tool.complete', {
			session_id: 'session-1',
			seq: 11,
			replay_epoch: 'epoch-1',
			event_id: 'event-11'
		});
		const bridge = {
			get_events_since: vi.fn(async () => ({ events: [replayed_event, replayed_event] }))
		} as unknown as HermesBridge;
		const coordinator = new SessionCoordinator(bridge);
		const received_events: GatewayEvent[] = [];
		coordinator.subscribe((received_event) => received_events.push(received_event));
		coordinator.handle_event(
			event('message.delta', {
				session_id: 'session-1',
				seq: 10,
				replay_epoch: 'epoch-1',
				event_id: 'event-10'
			})
		);

		await coordinator.recover_session('session-1', 'epoch-1');

		expect(bridge.get_events_since).toHaveBeenCalledWith('session-1', 10);
		expect(received_events.map((received_event) => received_event.payload.event_id)).toEqual([
			'event-10',
			'event-11'
		]);
	});

	it('loads full history when the replay epoch diverges', async () => {
		const bridge = {
			get_history: vi.fn(async () => ({ events: [] })),
			get_events_since: vi.fn()
		} as unknown as HermesBridge;
		const coordinator = new SessionCoordinator(bridge);
		coordinator.handle_event(
			event('message.delta', { session_id: 'session-1', seq: 5, replay_epoch: 'epoch-1' })
		);

		const recovery = await coordinator.recover_session('session-1', 'epoch-2');

		expect(recovery.mode).toBe('history');
		expect(bridge.get_history).toHaveBeenCalledWith('session-1');
		expect(bridge.get_events_since).not.toHaveBeenCalled();
	});
});
