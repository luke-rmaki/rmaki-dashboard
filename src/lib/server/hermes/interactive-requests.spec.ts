import { expect, it, vi } from 'vitest';
import { InteractiveRequestBroker } from './interactive-requests';

it('keeps approval requests open until the browser answers the original JSON-RPC id', async () => {
	const publish = vi.fn();
	const broker = new InteractiveRequestBroker(publish);
	const pending_answer = broker.open('approval', 'rpc-request-1', {
		session_id: 'session-1',
		command: 'echo safe'
	});

	expect(publish).toHaveBeenCalledWith({
		type: 'request.opened',
		payload: expect.objectContaining({
			request_id: 'rpc-request-1',
			request_type: 'approval',
			session_id: 'session-1'
		})
	});
	expect(broker.answer('rpc-request-1', { choice: 'once' })).toBe(true);
	await expect(pending_answer).resolves.toEqual({ choice: 'once' });
	expect(broker.answer('rpc-request-1', { choice: 'deny' })).toBe(false);
});

it('cancels disconnected requests and publishes visible cancellation', async () => {
	const publish = vi.fn();
	const broker = new InteractiveRequestBroker(publish);
	const pending_answer = broker.open('clarify', 'rpc-request-2', {
		session_id: 'session-1'
	});

	broker.cancel('rpc-request-2', 'Gateway disconnected');

	await expect(pending_answer).rejects.toThrow(/disconnected/i);
	expect(publish).toHaveBeenLastCalledWith({
		type: 'request.cancel',
		payload: { request_id: 'rpc-request-2', reason: 'Gateway disconnected' }
	});
});
