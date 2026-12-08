import { describe, expect, it, vi } from 'vitest';
import { calendar_read_tool, execute_calendar_read, type CalendarToolService } from './tool';

function service(status: 'current' | 'stale' = 'current'): CalendarToolService {
	return {
		get_events: vi.fn(async () => ({
			events: [
				{
					id: 'event-1',
					calendar_id: 'primary',
					title: 'Family appointment',
					start: '2026-10-09T10:00:00Z',
					end: '2026-10-09T11:00:00Z',
					all_day: false
				}
			],
			freshness: {
				status,
				source: 'google_calendar' as const,
				fetched_at: '2026-10-08T09:00:00Z'
			}
		}))
	};
}

describe('Hermes Calendar read tool', () => {
	it('defines one strict read-only operation and returns bounded provenance-aware results', async () => {
		const calendar_service = service('stale');
		const result = await execute_calendar_read(
			{
				start: '2026-10-08T00:00:00Z',
				end: '2026-10-15T00:00:00Z',
				max_results: 20
			},
			calendar_service
		);

		expect(calendar_read_tool.name).toBe('calendar.read_events');
		expect(calendar_read_tool.input_schema).toMatchObject({ additionalProperties: false });
		expect(result).toMatchObject({
			source: 'google_calendar',
			freshness: { status: 'stale' },
			events: [{ id: 'event-1' }],
			truncated: false
		});
		expect(calendar_service.get_events).toHaveBeenCalledOnce();
	});

	it('rejects ranges over 31 days, excessive limits, and mutation-shaped requests', async () => {
		const calendar_service = service();
		await expect(
			execute_calendar_read(
				{ start: '2026-01-01T00:00:00Z', end: '2026-03-01T00:00:00Z' },
				calendar_service
			)
		).rejects.toThrow(/31 days/i);
		await expect(
			execute_calendar_read(
				{
					start: '2026-10-08T00:00:00Z',
					end: '2026-10-09T00:00:00Z',
					max_results: 500
				},
				calendar_service
			)
		).rejects.toThrow(/invalid calendar tool input/i);
		await expect(
			execute_calendar_read(
				{
					start: '2026-10-08T00:00:00Z',
					end: '2026-10-09T00:00:00Z',
					operation: 'create',
					title: 'Do not create'
				},
				calendar_service
			)
		).rejects.toThrow(/invalid calendar tool input/i);
		expect(calendar_service.get_events).not.toHaveBeenCalled();
		expect('create' in calendar_read_tool).toBe(false);
	});
});
