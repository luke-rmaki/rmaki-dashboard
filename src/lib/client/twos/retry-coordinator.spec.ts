import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { open_twos_queue, type QueuedTwosMutation } from './queue';
import { TwosRetryCoordinator } from './retry-coordinator';

const database_names: string[] = [];

function database_name(): string {
	const name = `rmaki-twos-retry-${crypto.randomUUID()}`;
	database_names.push(name);
	return name;
}

function mutation(id: string, created_at: string) {
	return {
		id,
		operation: 'update_task' as const,
		thing_id: `thing-${id}`,
		list_id: 'list-1',
		expected_updated: '2026-10-08T09:00:00Z',
		payload: { completed: true },
		created_at
	};
}

class VisibilityTarget extends EventTarget {
	visibilityState: DocumentVisibilityState = 'hidden';
}

afterEach(async () => {
	await Promise.all(
		database_names.splice(0).map(
			(name) =>
				new Promise<void>((resolve) => {
					const request = indexedDB.deleteDatabase(name);
					request.onsuccess = () => resolve();
					request.onerror = () => resolve();
				})
		)
	);
});

describe('TwosRetryCoordinator', () => {
	it('retries pending work in creation order on initial load without Background Sync', async () => {
		const queue = await open_twos_queue(database_name());
		await queue.enqueue(mutation('later', '2026-10-08T10:00:00Z'));
		await queue.enqueue(mutation('earlier', '2026-10-08T09:00:00Z'));
		const send = vi.fn(async (mutation: QueuedTwosMutation) => {
			void mutation;
			return { outcome: 'confirmed' as const };
		});
		const coordinator = new TwosRetryCoordinator({ queue, send });

		await coordinator.start();

		expect(send.mock.calls.map(([item]) => item.id)).toEqual(['earlier', 'later']);
		expect((await queue.list()).every(({ state }) => state === 'confirmed')).toBe(true);
		coordinator.stop();
		queue.close();
	});

	it('retries offline work on online and foreground/resume events', async () => {
		const queue = await open_twos_queue(database_name());
		await queue.enqueue(mutation('mutation-1', '2026-10-08T09:00:00Z'));
		const lifecycle = new EventTarget();
		const document_target = new VisibilityTarget();
		const send = vi
			.fn()
			.mockRejectedValueOnce(new Error('offline'))
			.mockResolvedValue({ outcome: 'confirmed' as const });
		const coordinator = new TwosRetryCoordinator({
			queue,
			send,
			lifecycle_target: lifecycle,
			document_target
		});
		await coordinator.start();
		expect((await queue.get('mutation-1'))?.state).toBe('pending');

		lifecycle.dispatchEvent(new Event('online'));
		await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(2));
		expect((await queue.get('mutation-1'))?.state).toBe('confirmed');

		await queue.set_state('mutation-1', 'pending');
		document_target.visibilityState = 'visible';
		document_target.dispatchEvent(new Event('visibilitychange'));
		await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(3));
		coordinator.stop();
		queue.close();
	});

	it('retains conflicts and rejected input without automatic duplicate retry', async () => {
		const queue = await open_twos_queue(database_name());
		await queue.enqueue(mutation('mutation-1', '2026-10-08T09:00:00Z'));
		const send = vi.fn(async () => ({ outcome: 'conflict' as const }));
		const coordinator = new TwosRetryCoordinator({ queue, send });
		await coordinator.start();
		await coordinator.retry();

		expect(send).toHaveBeenCalledTimes(1);
		expect(await queue.get('mutation-1')).toMatchObject({
			state: 'conflict',
			payload: { completed: true }
		});
		coordinator.stop();
		queue.close();
	});
});
