import { describe, expect, it, vi } from 'vitest';
import { execute_twos_tool, twos_tools, type TwosToolService } from './tool';

const task = {
	id: 'thing-1',
	list_id: 'list-1',
	type: 'todo' as const,
	text: 'Call dentist',
	completed: false,
	canceled: false,
	created: '2026-10-08T08:00:00Z',
	updated: '2026-10-08T09:00:00Z'
};

function service(): TwosToolService {
	return {
		get_tasks: vi.fn(async () => ({
			tasks: [task],
			freshness: {
				status: 'stale' as const,
				source: 'twos' as const,
				fetched_at: '2026-10-08T09:00:00Z'
			}
		})),
		apply_mutation: vi.fn(async () => ({
			outcome: 'unresolved',
			duplicate: false
		}))
	};
}

describe('Hermes Twos tools', () => {
	it('returns bounded reads with source, freshness, and synchronization metadata', async () => {
		const twos_service = service();
		const result = await execute_twos_tool(
			'twos.read_tasks',
			{ limit: 25, completed: false },
			twos_service
		);

		expect(result).toMatchObject({
			source: 'twos',
			freshness: { status: 'stale' },
			tasks: [{ id: 'thing-1', synchronization: 'confirmed' }]
		});
		expect(twos_service.get_tasks).toHaveBeenCalledWith({ limit: 25, completed: false });
	});

	it('reports unconfirmed mutation outcomes without presenting synchronization', async () => {
		const twos_service = service();
		const result = await execute_twos_tool(
			'twos.update_task',
			{
				mutation_id: 'mutation-1',
				thing_id: 'thing-1',
				expected_updated: '2026-10-08T09:00:00Z',
				completed: true
			},
			twos_service
		);

		expect(result).toMatchObject({
			source: 'twos',
			synchronization: { outcome: 'unresolved', confirmed: false }
		});
		expect(twos_service.apply_mutation).toHaveBeenCalledWith(
			expect.objectContaining({ operation: 'update_task', payload: { completed: true } })
		);
	});

	it('exposes only confirmed operations and rejects deletion, oversized reads, and secret fields', async () => {
		const names = twos_tools.map(({ name }) => name);
		expect(names).toEqual([
			'twos.read_tasks',
			'twos.create_task',
			'twos.update_task',
			'twos.set_reminder',
			'twos.remove_reminder'
		]);
		expect(names.some((name) => name.includes('delete'))).toBe(false);
		await expect(
			execute_twos_tool('twos.delete_task', { id: 'thing-1' }, service())
		).rejects.toThrow(/unsupported/i);
		await expect(execute_twos_tool('twos.read_tasks', { limit: 500 }, service())).rejects.toThrow(
			/invalid/i
		);
		await expect(
			execute_twos_tool('twos.read_tasks', { limit: 10, auth_token: 'secret' }, service())
		).rejects.toThrow(/invalid/i);
	});
});
