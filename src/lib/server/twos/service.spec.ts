import { describe, expect, it, vi } from 'vitest';
import type { TwosAdapter, TwosTask } from './adapter';
import type { TwosMutationCoordinator } from './mutation-coordinator';
import { TwosService, type TwosSnapshotRepository } from './service';

const task: TwosTask = {
	id: 'thing-1',
	list_id: 'list-1',
	type: 'todo',
	text: 'Call dentist',
	completed: false,
	canceled: false,
	created: '2026-10-08T08:00:00Z',
	updated: '2026-10-08T09:00:00Z'
};

function snapshots(payload?: unknown): TwosSnapshotRepository {
	return {
		get: vi.fn(() =>
			payload === undefined
				? undefined
				: {
						payload,
						fetched_at: new Date('2026-10-08T09:00:00Z'),
						last_success_at: new Date('2026-10-08T09:00:00Z')
					}
		),
		upsert: vi.fn()
	};
}

describe('TwosService', () => {
	it('caches current tasks with Twos provenance', async () => {
		const adapter = { list_tasks: vi.fn(async () => [task]) } as unknown as TwosAdapter;
		const cache = snapshots();
		const service = new TwosService(adapter, cache, {} as TwosMutationCoordinator);

		const result = await service.get_tasks({ limit: 50 });

		expect(result).toMatchObject({
			tasks: [task],
			freshness: { status: 'current', source: 'twos' }
		});
		expect(cache.upsert).toHaveBeenCalledOnce();
	});

	it('labels cached tasks stale when Twos is unavailable', async () => {
		const adapter = {
			list_tasks: vi.fn(async () => {
				throw new Error('upstream secret');
			})
		} as unknown as TwosAdapter;
		const service = new TwosService(
			adapter,
			snapshots({ tasks: [task] }),
			{} as TwosMutationCoordinator
		);

		const result = await service.get_tasks({ limit: 50 });

		expect(result).toMatchObject({ tasks: [task], freshness: { status: 'stale', source: 'twos' } });
	});
});
