import { afterEach, describe, expect, it, vi } from 'vitest';
import type { QueuedTwosMutation } from './queue';
import { send_mutation } from './send-mutation';

const mutation: QueuedTwosMutation = {
	id: 'mutation-1',
	operation: 'update_task',
	thing_id: 'task-1',
	list_id: 'list-1',
	expected_updated: '2026-03-18T10:00:00Z',
	payload: { completed: true },
	created_at: '2026-03-18T10:01:00Z',
	state: 'pending',
	attempts: 0
};

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('send_mutation', () => {
	it('posts the mutation transport shape and returns its outcome', async () => {
		const fetch_mock = vi.fn().mockResolvedValue(
			new Response(JSON.stringify({ outcome: 'confirmed' }), {
				status: 200,
				headers: { 'content-type': 'application/json' }
			})
		);
		vi.stubGlobal('fetch', fetch_mock);

		await expect(send_mutation(mutation)).resolves.toEqual({ outcome: 'confirmed' });
		expect(fetch_mock).toHaveBeenCalledWith('/api/twos', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				id: 'mutation-1',
				operation: 'update_task',
				thing_id: 'task-1',
				list_id: 'list-1',
				expected_updated: '2026-03-18T10:00:00Z',
				payload: { completed: true }
			})
		});
	});

	it('rejects unavailable and invalid mutation responses', async () => {
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 503 })));
		await expect(send_mutation(mutation)).rejects.toThrow('Twos is unavailable');

		vi.stubGlobal(
			'fetch',
			vi
				.fn()
				.mockResolvedValue(
					new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } })
				)
		);
		await expect(send_mutation(mutation)).rejects.toThrow(
			'Twos returned an invalid mutation response'
		);
	});
});
