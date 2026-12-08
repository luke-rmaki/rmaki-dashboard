import { describe, expect, it } from 'vitest';
import fixture from './dashboard-tools.fixture.json';
import { DashboardToolRegistry } from './registry';

const registry = new DashboardToolRegistry({
	calendar: {
		get_events: async () => ({
			events: [],
			freshness: {
				status: 'current',
				source: 'google_calendar',
				fetched_at: '2026-10-08T09:00:00Z'
			}
		})
	},
	twos: {
		get_tasks: async () => ({
			tasks: [],
			freshness: { status: 'current', source: 'twos', fetched_at: '2026-10-08T09:00:00Z' }
		}),
		apply_mutation: async () => ({ outcome: 'confirmed', duplicate: false })
	}
});

describe('dashboard tool contract fixture', () => {
	it('matches the packaged registry exactly', () => {
		expect(registry.list_tools().map(({ name }) => name)).toEqual(fixture.tool_names);
	});

	it('keeps every prohibited capability absent', () => {
		const names = registry.list_tools().map(({ name }) => name);
		for (const prohibited of fixture.prohibited_capabilities) {
			expect(names.some((name) => name.startsWith(prohibited))).toBe(false);
		}
	});
});
