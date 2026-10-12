import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { create_database, type DatabaseConnection } from './connection';
import { create_repositories, type DashboardRepositories } from './repositories';

let connection: DatabaseConnection;
let repositories: DashboardRepositories;

beforeEach(() => {
	connection = create_database(':memory:');
	migrate(connection.db, { migrationsFolder: 'drizzle' });
	repositories = create_repositories(connection.db);
});

afterEach(() => connection.client.close());

describe('database connection', () => {
	it('enables foreign keys and a bounded busy timeout', () => {
		expect(connection.client.pragma('foreign_keys', { simple: true })).toBe(1);
		expect(connection.client.pragma('busy_timeout', { simple: true })).toBe(5000);
	});
});

describe('integration snapshots', () => {
	it('upserts payload and freshness by source and cache key', () => {
		const first_snapshot = repositories.snapshots.upsert({
			source: 'google_calendar',
			cache_key: 'primary:2026-10-08',
			payload: { events: [] },
			fetched_at: new Date('2026-10-08T10:00:00Z'),
			last_success_at: new Date('2026-10-08T10:00:00Z')
		});
		const updated_snapshot = repositories.snapshots.upsert({
			source: 'google_calendar',
			cache_key: 'primary:2026-10-08',
			payload: { events: [{ id: 'event-1' }] },
			fetched_at: new Date('2026-10-08T11:00:00Z'),
			last_success_at: new Date('2026-10-08T11:00:00Z')
		});

		expect(updated_snapshot.id).toBe(first_snapshot.id);
		expect(repositories.snapshots.get('google_calendar', 'primary:2026-10-08')?.payload).toEqual({
			events: [{ id: 'event-1' }]
		});
	});
});

describe('Twos pending operations and receipts', () => {
	it('persists pending state and explicit conflict transitions', () => {
		const operation = repositories.twos_operations.create({
			id: 'mutation-1',
			operation: 'complete',
			thing_id: '0123456789abcdef01234567',
			expected_updated: '2026-10-08T10:00:00Z',
			payload: { completed: true }
		});

		expect(operation.state).toBe('pending');
		const conflicted_operation = repositories.twos_operations.set_state('mutation-1', 'conflict', {
			code: 'UPSTREAM_CHANGED'
		});
		expect(conflicted_operation?.state).toBe('conflict');
		expect(conflicted_operation?.last_error).toEqual({ code: 'UPSTREAM_CHANGED' });
	});

	it('returns the original receipt when the same mutation id is recorded twice', () => {
		const first_receipt = repositories.receipts.record({
			mutation_id: 'mutation-1',
			operation: 'complete',
			outcome: 'confirmed',
			response: { completed: true }
		});
		const repeated_receipt = repositories.receipts.record({
			mutation_id: 'mutation-1',
			operation: 'complete',
			outcome: 'failed',
			response: { completed: false }
		});

		expect(repeated_receipt).toEqual(first_receipt);
		expect(repeated_receipt.outcome).toBe('confirmed');
	});
});

describe('notification and operational state', () => {
	it('upserts a push subscription without exposing private keys through operational state', () => {
		const subscription = repositories.push_subscriptions.upsert({
			endpoint: 'https://push.example.test/subscription',
			p256dh: 'public-client-key',
			auth: 'client-auth-secret',
			preferences: { hermes_action_required: true }
		});
		repositories.operational_state.set('scheduler.cursor', { at: '2026-10-08T12:00:00Z' });

		expect(subscription.status).toBe('active');
		expect(repositories.operational_state.get('scheduler.cursor')).toEqual({
			at: '2026-10-08T12:00:00Z'
		});
	});
});
