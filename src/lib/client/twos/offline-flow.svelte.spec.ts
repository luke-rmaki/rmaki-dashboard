import { afterEach, describe, expect, it, vi } from 'vitest';
import { open_twos_queue } from './queue';
import { TwosRetryCoordinator } from './retry-coordinator';

const database_names: string[] = [];

function database_name(): string {
	const name = `rmaki-twos-browser-${crypto.randomUUID()}`;
	database_names.push(name);
	return name;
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

describe('Twos offline browser flow', () => {
	it('queues offline work, survives reopen, synchronizes on reconnect, and retains input', async () => {
		const name = database_name();
		const first = await open_twos_queue(name);
		await first.enqueue({
			id: 'mutation-1',
			operation: 'update_task',
			thing_id: 'thing-1',
			list_id: 'list-1',
			expected_updated: '2026-10-08T09:00:00Z',
			payload: { completed: true },
			created_at: '2026-10-08T10:00:00Z'
		});
		first.close();

		const reopened = await open_twos_queue(name);
		expect(await reopened.get('mutation-1')).toMatchObject({
			state: 'pending',
			payload: { completed: true }
		});

		const lifecycle = new EventTarget();
		const send = vi
			.fn()
			.mockRejectedValueOnce(new Error('offline'))
			.mockImplementation(async () => ({
				outcome: 'confirmed' as const
			}));
		const coordinator = new TwosRetryCoordinator({
			queue: reopened,
			send,
			lifecycle_target: lifecycle,
			register_background_sync: async () => undefined
		});
		await coordinator.start();
		expect(await reopened.get('mutation-1')).toMatchObject({
			state: 'pending',
			payload: { completed: true },
			last_error: { code: 'offline' }
		});

		lifecycle.dispatchEvent(new Event('online'));
		await vi.waitFor(async () =>
			expect(await reopened.get('mutation-1')).toMatchObject({ state: 'confirmed' })
		);
		expect(await reopened.get('mutation-1')).toMatchObject({
			payload: { completed: true },
			attempts: 2
		});

		coordinator.stop();
		reopened.close();
	});
});
