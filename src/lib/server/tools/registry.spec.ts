import { describe, expect, it, vi } from 'vitest';
import { DashboardToolError, DashboardToolRegistry } from './registry';
import type { CalendarToolService } from '../calendar/tool';
import type { TwosToolService } from '../twos/tool';

const calendar_service: CalendarToolService = {
	get_events: vi.fn(async () => ({
		events: [],
		freshness: {
			status: 'current' as const,
			source: 'google_calendar' as const,
			fetched_at: '2026-10-08T09:00:00Z'
		}
	}))
};

const twos_service: TwosToolService = {
	get_tasks: vi.fn(async () => ({
		tasks: [],
		freshness: {
			status: 'current' as const,
			source: 'twos' as const,
			fetched_at: '2026-10-08T09:00:00Z'
		}
	})),
	apply_mutation: vi.fn(async () => ({ outcome: 'confirmed', duplicate: false }))
};

describe('DashboardToolRegistry', () => {
	it('publishes strict typed definitions with bounded reads and no Calendar, SQL, deletion, or secret access', () => {
		const registry = new DashboardToolRegistry({ calendar: calendar_service, twos: twos_service });
		const tools = registry.list_tools();
		const names = tools.map(({ name }) => name);

		expect(names).toContain('calendar.read_events');
		expect(names).toContain('twos.read_tasks');
		expect(
			names.some((name) => /calendar\.(create|update|delete)|sql|secret|credential/i.test(name))
		).toBe(false);
		expect(names.some((name) => name.includes('delete'))).toBe(false);
		expect(tools.every(({ input_schema }) => input_schema.additionalProperties === false)).toBe(
			true
		);
		expect(JSON.stringify(tools)).not.toMatch(/token|password|subscription/i);
	});

	it('dispatches bounded Calendar and Twos reads with provenance and freshness', async () => {
		const registry = new DashboardToolRegistry({ calendar: calendar_service, twos: twos_service });
		const calendar = await registry.execute('calendar.read_events', {
			start: '2026-10-08T00:00:00Z',
			end: '2026-10-09T00:00:00Z',
			max_results: 10
		});
		const twos = await registry.execute('twos.read_tasks', { limit: 10 });

		expect(calendar).toMatchObject({ source: 'google_calendar', freshness: { status: 'current' } });
		expect(twos).toMatchObject({ source: 'twos', freshness: { status: 'current' } });
	});

	it('returns normalized safe errors for unsupported, invalid, and secret-bearing failures', async () => {
		const failing_calendar: CalendarToolService = {
			get_events: vi.fn(async () => {
				throw new Error('google-refresh-token-secret');
			})
		};
		const registry = new DashboardToolRegistry({ calendar: failing_calendar, twos: twos_service });

		await expect(registry.execute('database.sql', { query: 'select *' })).rejects.toMatchObject({
			code: 'unsupported_tool'
		});
		await expect(registry.execute('twos.read_tasks', { limit: 500 })).rejects.toMatchObject({
			code: 'invalid_input'
		});
		const failure = await registry
			.execute('calendar.read_events', {
				start: '2026-10-08T00:00:00Z',
				end: '2026-10-09T00:00:00Z'
			})
			.catch((error: DashboardToolError) => error);
		expect(failure).toMatchObject({ code: 'execution_failed', message: 'Tool execution failed' });
		expect(JSON.stringify(failure)).not.toContain('google-refresh-token-secret');
	});
});
