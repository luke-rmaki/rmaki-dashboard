import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export type CachedIntegrationSnapshot<T = unknown> = {
	key: string;
	payload: T;
	fetched_at: string;
};

interface IntegrationCacheDatabase extends DBSchema {
	snapshots: {
		key: string;
		value: CachedIntegrationSnapshot;
	};
}

export class IntegrationCache {
	constructor(private readonly database: IDBPDatabase<IntegrationCacheDatabase>) {}

	put<T>(snapshot: CachedIntegrationSnapshot<T>): Promise<string> {
		return this.database.put('snapshots', snapshot);
	}

	get<T>(key: string): Promise<CachedIntegrationSnapshot<T> | undefined> {
		return this.database.get('snapshots', key) as Promise<CachedIntegrationSnapshot<T> | undefined>;
	}

	close(): void {
		this.database.close();
	}
}

export async function open_integration_cache(database_name = 'rmaki-integration-cache') {
	const database = await openDB<IntegrationCacheDatabase>(database_name, 1, {
		upgrade(db) {
			db.createObjectStore('snapshots', { keyPath: 'key' });
		}
	});
	return new IntegrationCache(database);
}
