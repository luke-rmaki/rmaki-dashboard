import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { describe, expect, it } from 'vitest';
import { create_database } from './connection';

describe('initial database migration', () => {
	it('creates every MVP table and is safe to run repeatedly', () => {
		const connection = create_database(':memory:');
		migrate(connection.db, { migrationsFolder: 'drizzle' });
		migrate(connection.db, { migrationsFolder: 'drizzle' });

		const table_names = connection.client
			.prepare("select name from sqlite_master where type = 'table' and name not like 'sqlite_%'")
			.all()
			.map((row) => (row as { name: string }).name);
		connection.client.close();

		expect(table_names).toEqual(
			expect.arrayContaining([
				'integration_snapshots',
				'mutation_receipts',
				'operational_state',
				'push_subscriptions',
				'twos_pending_operations'
			])
		);
	});
});
