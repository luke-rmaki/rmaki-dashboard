import type { Diagnostics } from '../diagnostics';
import type { TwosAdapter, TwosTask } from './adapter';
import type { TwosMutationCoordinator, TwosMutationOperation } from './mutation-coordinator';

export type TwosSnapshotRepository = {
	get(
		source: 'twos',
		cache_key: string
	): { payload: unknown; fetched_at: Date; last_success_at: Date | null } | undefined;
	upsert(input: {
		source: 'twos';
		cache_key: string;
		payload: unknown;
		fetched_at: Date;
		last_success_at: Date;
	}): unknown;
};

export type TwosTasksResult = {
	tasks: TwosTask[];
	freshness: {
		status: 'current' | 'stale';
		source: 'twos';
		fetched_at: string;
	};
};

function cache_key(input: { limit: number; list_id?: string; completed?: boolean }): string {
	return JSON.stringify({
		limit: input.limit,
		list_id: input.list_id ?? null,
		completed: input.completed ?? null
	});
}

function cached_tasks(payload: unknown): TwosTask[] | undefined {
	if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return undefined;
	const tasks = (payload as Record<string, unknown>).tasks;
	return Array.isArray(tasks) ? (tasks as TwosTask[]) : undefined;
}

export class TwosService {
	constructor(
		private readonly adapter: TwosAdapter,
		private readonly snapshots: TwosSnapshotRepository,
		private readonly mutations: TwosMutationCoordinator,
		private readonly diagnostics?: Diagnostics
	) {}

	async get_tasks(input: {
		limit: number;
		list_id?: string;
		completed?: boolean;
	}): Promise<TwosTasksResult> {
		const key = cache_key(input);
		try {
			const tasks = await this.adapter.list_tasks(input);
			const fetched_at = new Date();
			this.snapshots.upsert({
				source: 'twos',
				cache_key: key,
				payload: { tasks },
				fetched_at,
				last_success_at: fetched_at
			});
			this.diagnostics?.record('integration.refresh', {
				source: 'twos',
				freshness: 'current',
				outcome: 'success',
				item_count: tasks.length
			});
			return {
				tasks,
				freshness: { status: 'current', source: 'twos', fetched_at: fetched_at.toISOString() }
			};
		} catch {
			const snapshot = this.snapshots.get('twos', key);
			const tasks = snapshot ? cached_tasks(snapshot.payload) : undefined;
			if (!snapshot || !tasks) {
				this.diagnostics?.record('integration.refresh', {
					source: 'twos',
					freshness: 'unavailable',
					outcome: 'failed'
				});
				throw new Error('Twos data is unavailable');
			}
			this.diagnostics?.record('integration.refresh', {
				source: 'twos',
				freshness: 'stale',
				outcome: 'fallback',
				item_count: tasks.length
			});
			return {
				tasks,
				freshness: {
					status: 'stale',
					source: 'twos',
					fetched_at: snapshot.fetched_at.toISOString()
				}
			};
		}
	}

	apply_mutation(operation: TwosMutationOperation) {
		return this.mutations.apply(operation);
	}
}
