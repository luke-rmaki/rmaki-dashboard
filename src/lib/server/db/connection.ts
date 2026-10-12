import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema';

export function create_database(database_url: string) {
	const client = new Database(database_url);
	client.pragma('foreign_keys = ON');
	client.pragma('busy_timeout = 5000');
	client.pragma('synchronous = NORMAL');
	if (database_url !== ':memory:') client.pragma('journal_mode = WAL');
	const db = drizzle(client, { schema });
	return { client, db };
}

export type DatabaseConnection = ReturnType<typeof create_database>;
export type DashboardDatabase = DatabaseConnection['db'];
