import { describe, expect, it, vi } from 'vitest';
import { TwosAdapter, type TwosTransport } from './adapter';

const thing = {
	id: 'thing-1',
	list_id: 'list-1',
	type: 'todo',
	text: 'Call dentist',
	completed: false,
	canceled: false,
	tags: ['home'],
	note: 'Ask about Friday',
	url: 'https://www.twosapp.com/thing-1',
	created: '2026-10-08T08:00:00Z',
	updated: '2026-10-08T09:00:00Z'
};

describe('TwosAdapter', () => {
	it('paginates from page zero, normalizes verified fields, and stops at the requested bound', async () => {
		const call = vi
			.fn()
			.mockResolvedValueOnce({
				things: Array.from({ length: 50 }, (_, index) => ({ ...thing, id: `a-${index}` })),
				has_more: true
			})
			.mockResolvedValueOnce({
				things: Array.from({ length: 50 }, (_, index) => ({ ...thing, id: `b-${index}` })),
				has_more: true
			});
		const adapter = new TwosAdapter({ transport: { call }, timeout_ms: 100 });

		const tasks = await adapter.list_tasks({ limit: 75, list_id: 'list-1' });

		expect(tasks).toHaveLength(75);
		expect(tasks[0]).toEqual(thing_with_id('a-0'));
		expect(call).toHaveBeenNthCalledWith(
			1,
			'list_things',
			expect.objectContaining({ page: 0, list_id: 'list-1', type: 'todo' }),
			expect.any(AbortSignal)
		);
		expect(call).toHaveBeenNthCalledWith(
			2,
			'list_things',
			expect.objectContaining({ page: 1 }),
			expect.any(AbortSignal)
		);
	});

	it('exposes only contract-confirmed mutations with exact upstream operation names', async () => {
		const call = vi.fn(
			async (name: string, input: Record<string, unknown>, signal: AbortSignal) => {
				void name;
				void input;
				void signal;
				return { thing };
			}
		);
		const adapter = new TwosAdapter({ transport: { call }, timeout_ms: 100 });

		await adapter.create_task({ list_id: 'list-1', text: 'Buy milk' });
		await adapter.update_task({ id: 'thing-1', completed: true });
		await adapter.set_reminder({ id: 'thing-1', date: '2026-10-10T09:00:00Z' });
		await adapter.remove_reminder({ id: 'thing-1' });

		expect(call.mock.calls.map(([name]) => name)).toEqual([
			'create_thing',
			'update_thing',
			'set_reminder',
			'remove_reminder'
		]);
		expect(call.mock.calls[0][1]).toMatchObject({
			type: 'todo',
			list_id: 'list-1',
			text: 'Buy milk'
		});
		expect('delete_task' in adapter).toBe(false);
		expect('delete_list' in adapter).toBe(false);
	});

	it('normalizes rejected and timed-out calls without reporting confirmation', async () => {
		const rejected = new TwosAdapter({
			transport: {
				call: vi.fn(async () => {
					throw new Error('provider rejected secret payload');
				})
			},
			timeout_ms: 100
		});
		const timed_out_transport: TwosTransport = {
			call: (_name, _input, signal) =>
				new Promise((_resolve, reject) => {
					signal.addEventListener('abort', () => reject(signal.reason));
				})
		};
		const timed_out = new TwosAdapter({ transport: timed_out_transport, timeout_ms: 5 });

		await expect(rejected.update_task({ id: 'thing-1', completed: true })).rejects.toMatchObject({
			kind: 'rejected'
		});
		await expect(rejected.update_task({ id: 'thing-1', completed: true })).rejects.not.toThrow(
			'provider rejected secret payload'
		);
		await expect(timed_out.get_task('thing-1')).rejects.toEqual(
			expect.objectContaining({ kind: 'timeout' })
		);
	});
});

function thing_with_id(id: string) {
	return { ...thing, id };
}
