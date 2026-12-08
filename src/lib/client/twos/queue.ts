import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export type QueuedTwosMutation = {
	id: string;
	operation: 'create_task' | 'update_task' | 'set_reminder' | 'remove_reminder';
	thing_id?: string;
	list_id?: string;
	expected_updated?: string;
	payload: Record<string, unknown>;
	created_at: string;
	state: 'pending' | 'confirmed' | 'conflict' | 'failed' | 'unresolved';
	attempts: number;
	last_error?: unknown;
};

export type NewQueuedTwosMutation = Omit<QueuedTwosMutation, 'state' | 'attempts' | 'last_error'>;

interface TwosQueueDatabase extends DBSchema {
	mutations: {
		key: string;
		value: QueuedTwosMutation;
		indexes: { 'by-created-at': string };
	};
}

export class TwosMutationQueue {
	constructor(private readonly database: IDBPDatabase<TwosQueueDatabase>) {}

	async enqueue(input: NewQueuedTwosMutation): Promise<QueuedTwosMutation> {
		const transaction = this.database.transaction('mutations', 'readwrite');
		const existing = await transaction.store.get(input.id);
		if (existing) {
			await transaction.done;
			return existing;
		}
		const queued: QueuedTwosMutation = { ...input, state: 'pending', attempts: 0 };
		await transaction.store.add(queued);
		await transaction.done;
		return queued;
	}

	list(): Promise<QueuedTwosMutation[]> {
		return this.database.getAllFromIndex('mutations', 'by-created-at');
	}

	get(id: string): Promise<QueuedTwosMutation | undefined> {
		return this.database.get('mutations', id);
	}

	async record_attempt(id: string): Promise<QueuedTwosMutation | undefined> {
		const mutation = await this.get(id);
		if (!mutation) return undefined;
		const updated = { ...mutation, attempts: mutation.attempts + 1 };
		await this.database.put('mutations', updated);
		return updated;
	}

	async set_state(
		id: string,
		state: QueuedTwosMutation['state'],
		last_error?: unknown
	): Promise<QueuedTwosMutation | undefined> {
		const mutation = await this.get(id);
		if (!mutation) return undefined;
		const updated: QueuedTwosMutation = {
			...mutation,
			state,
			...(last_error === undefined ? {} : { last_error })
		};
		await this.database.put('mutations', updated);
		return updated;
	}

	close(): void {
		this.database.close();
	}
}

export async function open_twos_queue(database_name = 'rmaki-twos-mutations') {
	const database = await openDB<TwosQueueDatabase>(database_name, 1, {
		upgrade(db) {
			const store = db.createObjectStore('mutations', { keyPath: 'id' });
			store.createIndex('by-created-at', 'created_at');
		}
	});
	return new TwosMutationQueue(database);
}
