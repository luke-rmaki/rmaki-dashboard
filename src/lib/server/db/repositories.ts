import { and, eq, inArray, sql } from 'drizzle-orm';
import type { DashboardDatabase } from './connection';
import {
	integration_snapshots,
	mutation_receipts,
	operational_state,
	push_subscriptions,
	twos_pending_operations,
	type IntegrationSource,
	type MutationOutcome,
	type TwosOperationState
} from './schema';

type SnapshotInput = {
	source: IntegrationSource;
	cache_key: string;
	payload: unknown;
	fetched_at: Date;
	last_success_at?: Date;
	last_error?: unknown;
};

type TwosOperationInput = {
	id: string;
	operation: string;
	thing_id?: string;
	list_id?: string;
	expected_updated?: string;
	payload: unknown;
};

type ReceiptInput = {
	mutation_id: string;
	operation: string;
	outcome: MutationOutcome;
	response?: unknown;
};

type PushSubscriptionInput = {
	endpoint: string;
	p256dh: string;
	auth: string;
	preferences: Record<string, boolean>;
};

export function create_repositories(db: DashboardDatabase) {
	const snapshots = {
		get(source: IntegrationSource, cache_key: string) {
			return db
				.select()
				.from(integration_snapshots)
				.where(
					and(
						eq(integration_snapshots.source, source),
						eq(integration_snapshots.cache_key, cache_key)
					)
				)
				.get();
		},
		upsert(input: SnapshotInput) {
			const updated_at = new Date();
			return db
				.insert(integration_snapshots)
				.values({ ...input, updated_at })
				.onConflictDoUpdate({
					target: [integration_snapshots.source, integration_snapshots.cache_key],
					set: {
						payload: input.payload,
						fetched_at: input.fetched_at,
						last_success_at: input.last_success_at,
						last_error: input.last_error,
						updated_at
					}
				})
				.returning()
				.get();
		}
	};

	const twos_operations = {
		get(id: string) {
			return db
				.select()
				.from(twos_pending_operations)
				.where(eq(twos_pending_operations.id, id))
				.get();
		},
		create(input: TwosOperationInput) {
			return db.insert(twos_pending_operations).values(input).returning().get();
		},
		set_state(id: string, state: TwosOperationState, last_error?: unknown) {
			db.update(twos_pending_operations)
				.set({
					state,
					last_error,
					attempts: sql`${twos_pending_operations.attempts} + 1`,
					updated_at: new Date()
				})
				.where(eq(twos_pending_operations.id, id))
				.run();
			return this.get(id);
		},
		count_pending() {
			return (
				db
					.select({ count: sql<number>`count(*)` })
					.from(twos_pending_operations)
					.where(eq(twos_pending_operations.state, 'pending'))
					.get()?.count ?? 0
			);
		},
		list_reminder_operations() {
			return db
				.select()
				.from(twos_pending_operations)
				.where(
					and(
						eq(twos_pending_operations.state, 'confirmed'),
						inArray(twos_pending_operations.operation, ['set_reminder', 'remove_reminder'])
					)
				)
				.all();
		},
		list_sync_failures() {
			return db
				.select()
				.from(twos_pending_operations)
				.where(inArray(twos_pending_operations.state, ['failed', 'unresolved']))
				.all();
		}
	};

	const receipts = {
		get(mutation_id: string) {
			return db
				.select()
				.from(mutation_receipts)
				.where(eq(mutation_receipts.mutation_id, mutation_id))
				.get();
		},
		record(input: ReceiptInput) {
			const inserted_receipt = db
				.insert(mutation_receipts)
				.values(input)
				.onConflictDoNothing({ target: mutation_receipts.mutation_id })
				.returning()
				.get();
			return inserted_receipt ?? this.get(input.mutation_id)!;
		}
	};

	const subscriptions = {
		get_by_endpoint(endpoint: string) {
			return db
				.select()
				.from(push_subscriptions)
				.where(eq(push_subscriptions.endpoint, endpoint))
				.get();
		},
		get_by_id(id: string) {
			return db.select().from(push_subscriptions).where(eq(push_subscriptions.id, id)).get();
		},
		list_active() {
			return db
				.select()
				.from(push_subscriptions)
				.where(eq(push_subscriptions.status, 'active'))
				.all();
		},
		upsert(input: PushSubscriptionInput) {
			const updated_at = new Date();
			return db
				.insert(push_subscriptions)
				.values({ ...input, updated_at })
				.onConflictDoUpdate({
					target: push_subscriptions.endpoint,
					set: {
						p256dh: input.p256dh,
						auth: input.auth,
						preferences: input.preferences,
						status: 'active',
						last_error_code: null,
						updated_at
					}
				})
				.returning()
				.get();
		},
		update_preferences(id: string, preferences: Record<string, boolean>) {
			db.update(push_subscriptions)
				.set({ preferences, updated_at: new Date() })
				.where(eq(push_subscriptions.id, id))
				.run();
			return this.get_by_id(id);
		},
		disable(id: string, error_code?: string) {
			db.update(push_subscriptions)
				.set({ status: 'disabled', last_error_code: error_code, updated_at: new Date() })
				.where(eq(push_subscriptions.id, id))
				.run();
		},
		record_success(id: string, at: Date) {
			db.update(push_subscriptions)
				.set({ last_success_at: at, last_error_code: null, updated_at: at })
				.where(eq(push_subscriptions.id, id))
				.run();
		},
		record_failure(id: string, at: Date, error_code: string) {
			db.update(push_subscriptions)
				.set({ last_failure_at: at, last_error_code: error_code, updated_at: at })
				.where(eq(push_subscriptions.id, id))
				.run();
		}
	};

	const state = {
		get(key: string) {
			return db
				.select({ value: operational_state.value })
				.from(operational_state)
				.where(eq(operational_state.key, key))
				.get()?.value;
		},
		set(key: string, value: unknown) {
			const updated_at = new Date();
			return db
				.insert(operational_state)
				.values({ key, value, updated_at })
				.onConflictDoUpdate({
					target: operational_state.key,
					set: { value, updated_at }
				})
				.returning()
				.get();
		}
	};

	return {
		snapshots,
		twos_operations,
		receipts,
		push_subscriptions: subscriptions,
		operational_state: state
	};
}

export type DashboardRepositories = ReturnType<typeof create_repositories>;
