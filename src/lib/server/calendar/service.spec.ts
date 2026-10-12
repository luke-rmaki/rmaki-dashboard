import { describe, expect, it, vi } from 'vitest';
import type { GoogleCalendarAdapter } from './adapter';
import { CalendarService, type CalendarSnapshotRepository } from './service';

const range = {
	start: new Date('2026-10-08T00:00:00Z'),
	end: new Date('2026-10-10T00:00:00Z')
};

function repository_with(payload?: unknown): CalendarSnapshotRepository {
	let stored_payload = payload;
	return {
		get: vi.fn(() =>
			stored_payload === undefined
				? undefined
				: {
						payload: stored_payload,
						fetched_at: new Date('2026-10-08T09:00:00Z'),
						last_success_at: new Date('2026-10-08T09:00:00Z')
					}
		),
		upsert: vi.fn((input) => {
			stored_payload = input.payload;
			return input;
		})
	};
}

describe('CalendarService', () => {
	it('caches a current normalized response with source and freshness metadata', async () => {
		const adapter = {
			list_events: vi.fn(async () => [
				{
					id: 'event-1',
					calendar_id: 'primary',
					title: 'Appointment',
					start: '2026-10-08T10:00:00Z',
					end: '2026-10-08T11:00:00Z',
					all_day: false,
					updated_at: '2026-10-08T09:00:00Z'
				}
			])
		} as unknown as GoogleCalendarAdapter;
		const repository = repository_with();
		const service = new CalendarService(adapter, repository);

		const result = await service.get_events(range);

		expect(result.events).toHaveLength(1);
		expect(result.freshness).toMatchObject({ status: 'current', source: 'google_calendar' });
		expect(repository.upsert).toHaveBeenCalledTimes(1);
	});

	it('returns a labelled stale snapshot after a Google timeout', async () => {
		const cached_events = [{ id: 'cached-event' }];
		const adapter = {
			list_events: vi.fn(async () => {
				throw new Error('Calendar request timed out');
			})
		} as unknown as GoogleCalendarAdapter;
		const service = new CalendarService(adapter, repository_with({ events: cached_events }));

		const result = await service.get_events(range);

		expect(result.events).toEqual(cached_events);
		expect(result.freshness).toMatchObject({ status: 'stale', source: 'google_calendar' });
	});

	it('fails visibly when Google and cache are both unavailable', async () => {
		const adapter = {
			list_events: vi.fn(async () => {
				throw new Error('secret-google-error');
			})
		} as unknown as GoogleCalendarAdapter;
		const service = new CalendarService(adapter, repository_with());

		await expect(service.get_events(range)).rejects.toThrow('Calendar data is unavailable');
		await expect(service.get_events(range)).rejects.not.toThrow('secret-google-error');
	});
});
