import { describe, expect, it, vi } from 'vitest';
import { TwosAdapterError, type TwosTask } from './adapter';
import {
	TwosMutationCoordinator,
	type TwosMutationRepositories,
	type TwosMutationAdapter
} from './mutation-coordinator';

const current_task: TwosTask = {
	id: 'thing-1',
	list_id: 'list-1',
	type: 'todo',
	text: 'Call dentist',
	completed: false,
	canceled: false,
	created: '2026-10-08T08:00:00Z',
	updated: '2026-10-08T09:00:00Z'
};

function repositories(existing_receipt?: { outcome: 'confirmed'; response: unknown }) {
	const operations = new Map<string, Record<string, unknown>>();
	const receipts = new Map<string, Record<string, unknown>>();
	if (existing_receipt)
		receipts.set('mutation-1', { mutation_id: 'mutation-1', ...existing_receipt });
	const value: TwosMutationRepositories = {
		operations: {
			get: vi.fn((id) => operations.get(id)),
			create: vi.fn((input) => {
				const row = { ...input, state: 'pending', attempts: 0 };
				operations.set(input.id, row);
				return row;
			}),
			set_state: vi.fn((id, state, last_error) => {
				const row = { ...operations.get(id), state, last_error };
				operations.set(id, row);
				return row;
			})
		},
		receipts: {
			get: vi.fn((id) => receipts.get(id)),
			record: vi.fn((input) => {
				receipts.set(input.mutation_id, input);
				return input;
			})
		}
	};
	return { value, operations, receipts };
}

function operation(expected_updated = current_task.updated) {
	return {
		id: 'mutation-1',
		operation: 'update_task' as const,
		thing_id: current_task.id,
		list_id: current_task.list_id,
		expected_updated,
		payload: { completed: true }
	};
}

describe('TwosMutationCoordinator', () => {
	it('persists pending input, confirms an authoritative result, and records an immutable receipt', async () => {
		const repo = repositories();
		const adapter: TwosMutationAdapter = {
			get_task: vi.fn(async () => current_task),
			update_task: vi.fn(async () => ({
				...current_task,
				completed: true,
				updated: '2026-10-08T10:00:00Z'
			}))
		};
		const coordinator = new TwosMutationCoordinator(adapter, repo.value);

		const result = await coordinator.apply(operation());

		expect(repo.value.operations.create).toHaveBeenCalledWith(
			expect.objectContaining({ id: 'mutation-1', payload: { completed: true } })
		);
		expect(result).toMatchObject({ outcome: 'confirmed' });
		expect(repo.operations.get('mutation-1')).toMatchObject({ state: 'confirmed' });
		expect(repo.receipts.get('mutation-1')).toMatchObject({ outcome: 'confirmed' });
	});

	it('detects preflight conflicts and never overwrites changed upstream state', async () => {
		const repo = repositories();
		const adapter: TwosMutationAdapter = {
			get_task: vi.fn(async () => ({ ...current_task, updated: '2026-10-08T10:00:00Z' })),
			update_task: vi.fn()
		};
		const coordinator = new TwosMutationCoordinator(adapter, repo.value);

		const result = await coordinator.apply(operation('2026-10-08T09:00:00Z'));

		expect(result).toMatchObject({ outcome: 'conflict' });
		expect(adapter.update_task).not.toHaveBeenCalled();
		expect(repo.operations.get('mutation-1')).toMatchObject({ state: 'conflict' });
	});

	it.each([
		['timeout', 'unresolved'],
		['rejected', 'failed']
	] as const)('retains %s mutations in visible %s state', async (kind, state) => {
		const repo = repositories();
		const adapter: TwosMutationAdapter = {
			get_task: vi.fn(async () => current_task),
			update_task: vi.fn(async () => {
				throw new TwosAdapterError(kind);
			})
		};
		const coordinator = new TwosMutationCoordinator(adapter, repo.value);

		const result = await coordinator.apply(operation());

		expect(result).toMatchObject({ outcome: state });
		expect(repo.operations.get('mutation-1')).toMatchObject({ state });
		expect(repo.receipts.get('mutation-1')).toMatchObject({ outcome: state });
	});

	it('returns an existing receipt without repeating an upstream mutation', async () => {
		const repo = repositories({ outcome: 'confirmed', response: { id: 'thing-1' } });
		const adapter: TwosMutationAdapter = { get_task: vi.fn(), update_task: vi.fn() };
		const coordinator = new TwosMutationCoordinator(adapter, repo.value);

		const result = await coordinator.apply(operation());

		expect(result).toMatchObject({ outcome: 'confirmed', duplicate: true });
		expect(adapter.get_task).not.toHaveBeenCalled();
		expect(adapter.update_task).not.toHaveBeenCalled();
	});
});
