import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

export type IntegrationSource = 'google_calendar' | 'twos';
export type TwosOperationState = 'pending' | 'confirmed' | 'conflict' | 'failed' | 'unresolved';
export type MutationOutcome = 'confirmed' | 'conflict' | 'failed' | 'unresolved';
export type PushSubscriptionStatus = 'active' | 'disabled';

export const integration_snapshots = sqliteTable(
	'integration_snapshots',
	{
		id: text('id')
			.primaryKey()
			.$defaultFn(() => crypto.randomUUID()),
		source: text('source').$type<IntegrationSource>().notNull(),
		cache_key: text('cache_key').notNull(),
		payload: text('payload', { mode: 'json' }).$type<unknown>().notNull(),
		fetched_at: integer('fetched_at', { mode: 'timestamp_ms' }).notNull(),
		last_success_at: integer('last_success_at', { mode: 'timestamp_ms' }),
		last_error: text('last_error', { mode: 'json' }).$type<unknown>(),
		updated_at: integer('updated_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date())
	},
	(table) => [
		uniqueIndex('integration_snapshots_source_cache_key_unique').on(table.source, table.cache_key),
		index('integration_snapshots_source_fetched_at_idx').on(table.source, table.fetched_at)
	]
);

export const twos_pending_operations = sqliteTable(
	'twos_pending_operations',
	{
		id: text('id').primaryKey(),
		operation: text('operation').notNull(),
		thing_id: text('thing_id'),
		list_id: text('list_id'),
		expected_updated: text('expected_updated'),
		payload: text('payload', { mode: 'json' }).$type<unknown>().notNull(),
		state: text('state').$type<TwosOperationState>().notNull().default('pending'),
		attempts: integer('attempts').notNull().default(0),
		last_error: text('last_error', { mode: 'json' }).$type<unknown>(),
		created_at: integer('created_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date()),
		updated_at: integer('updated_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date())
	},
	(table) => [
		index('twos_pending_operations_state_created_at_idx').on(table.state, table.created_at),
		index('twos_pending_operations_thing_id_idx').on(table.thing_id)
	]
);

export const mutation_receipts = sqliteTable('mutation_receipts', {
	mutation_id: text('mutation_id').primaryKey(),
	operation: text('operation').notNull(),
	outcome: text('outcome').$type<MutationOutcome>().notNull(),
	response: text('response', { mode: 'json' }).$type<unknown>(),
	created_at: integer('created_at', { mode: 'timestamp_ms' })
		.notNull()
		.$defaultFn(() => new Date())
});

export const push_subscriptions = sqliteTable(
	'push_subscriptions',
	{
		id: text('id')
			.primaryKey()
			.$defaultFn(() => crypto.randomUUID()),
		endpoint: text('endpoint').notNull(),
		p256dh: text('p256dh').notNull(),
		auth: text('auth').notNull(),
		preferences: text('preferences', { mode: 'json' }).$type<Record<string, boolean>>().notNull(),
		status: text('status').$type<PushSubscriptionStatus>().notNull().default('active'),
		last_success_at: integer('last_success_at', { mode: 'timestamp_ms' }),
		last_failure_at: integer('last_failure_at', { mode: 'timestamp_ms' }),
		last_error_code: text('last_error_code'),
		created_at: integer('created_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date()),
		updated_at: integer('updated_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date())
	},
	(table) => [uniqueIndex('push_subscriptions_endpoint_unique').on(table.endpoint)]
);

export const operational_state = sqliteTable('operational_state', {
	key: text('key').primaryKey(),
	value: text('value', { mode: 'json' }).$type<unknown>().notNull(),
	updated_at: integer('updated_at', { mode: 'timestamp_ms' })
		.notNull()
		.$defaultFn(() => new Date())
});
