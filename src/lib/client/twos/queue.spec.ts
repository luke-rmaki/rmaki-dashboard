import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { open_twos_queue } from './queue';

const database_names: string[] = [];

function database_name(): string {
	const name = `rmaki-twos-queue-${crypto.randomUUID()}`;
	database_names.push(name);
	return name;
}

function mutation(id: string, created_at: string, completed: boolean) {
	return {
		id,
		operation: 'update_task' as const,
		thing_id: 'thing-1',
		list_id: 'list-1',
		expected_updated: '2026-10-08T09:00:00Z',
		payload: { completed },
		created_at
	};
}

afterEach(async () => {
	await Promise.all(
		database_names.splice(0).map(
			(name) =>
				new Promise<void>((resolve, reject) => {
					const request = indexedDB.deleteDatabase(name);
					request.onsuccess = () => resolve();
					request.onerror = () => reject(request.error);
				})
		)
	);
});

describe('TwosMutationQueue', () => {
	it('persists stable mutation IDs and creation ordering across close and reopen', async () => {
		const name = database_name();
		const first = await open_twos_queue(name);
		await first.enqueue(mutation('mutation-2', '2026-10-08T10:00:00Z', true));
		await first.enqueue(mutation('mutation-1', '2026-10-08T09:00:00Z', false));
		first.close();

		const reopened = await open_twos_queue(name);
		const queued = await reopened.list();

		expect(queued.map(({ id }) => id)).toEqual(['mutation-1', 'mutation-2']);
		expect(queued.every(({ state }) => state === 'pending')).toBe(true);
		reopened.close();
	});

	it('deduplicates repeated enqueue and retry by immutable mutation ID', async () => {
		const queue = await open_twos_queue(database_name());
		await queue.enqueue(mutation('mutation-1', '2026-10-08T09:00:00Z', true));
		await queue.enqueue(mutation('mutation-1', '2026-10-08T10:00:00Z', false));
		await queue.record_attempt('mutation-1');
		await queue.record_attempt('mutation-1');

		const queued = await queue.list();
		expect(queued).toHaveLength(1);
		expect(queued[0]).toMatchObject({
			id: 'mutation-1',
			payload: { completed: true },
			attempts: 2
		});
		queue.close();
	});

	it.each([
		['conflict', 'upstream_changed'],
		['failed', 'provider_rejected']
	] as const)('retains original input when a mutation enters %s state', async (state, code) => {
		const queue = await open_twos_queue(database_name());
		await queue.enqueue(mutation('mutation-1', '2026-10-08T09:00:00Z', true));
		await queue.set_state('mutation-1', state, { code });

		const [retained] = await queue.list();
		expect(retained).toMatchObject({
			state,
			payload: { completed: true },
			last_error: { code }
		});
		queue.close();
	});
});
