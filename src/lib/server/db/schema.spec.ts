import { getTableConfig } from 'drizzle-orm/sqlite-core';
import { describe, expect, it } from 'vitest';
import {
	integration_snapshots,
	mutation_receipts,
	operational_state,
	push_subscriptions,
	twos_pending_operations
} from './schema';

describe('MVP database schema', () => {
	it('defines only integration and operational tables', () => {
		const table_names = [
			integration_snapshots,
			mutation_receipts,
			operational_state,
			push_subscriptions,
			twos_pending_operations
		].map((table) => getTableConfig(table).name);

		expect(table_names.sort()).toEqual([
			'integration_snapshots',
			'mutation_receipts',
			'operational_state',
			'push_subscriptions',
			'twos_pending_operations'
		]);
		expect(table_names).not.toContain('meal_plans');
		expect(table_names).not.toContain('shopping_items');
	});
});
