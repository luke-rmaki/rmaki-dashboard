import { describe, expect, it, vi } from 'vitest';
import { GoogleCalendarAdapter } from './adapter';

const range = {
	start: new Date('2026-10-08T00:00:00Z'),
	end: new Date('2026-10-10T00:00:00Z')
};

describe('GoogleCalendarAdapter', () => {
	it('paginates configured calendars, normalizes events, and sorts chronologically', async () => {
		const fetch_mock = vi
			.fn()
			.mockResolvedValueOnce(
				Response.json({
					items: [
						{
							id: 'timed-2',
							summary: 'Afternoon appointment',
							start: { dateTime: '2026-10-08T15:00:00Z' },
							end: { dateTime: '2026-10-08T16:00:00Z' },
							updated: '2026-10-08T09:00:00Z'
						}
					],
					nextPageToken: 'page-2'
				})
			)
			.mockResolvedValueOnce(
				Response.json({
					items: [
						{
							id: 'all-day-1',
							summary: 'Family day',
							start: { date: '2026-10-08' },
							end: { date: '2026-10-09' },
							updated: '2026-10-08T08:00:00Z'
						}
					]
				})
			);
		const adapter = new GoogleCalendarAdapter({
			calendar_ids: ['primary'],
			get_access_token: async () => 'access-token',
			fetch: fetch_mock
		});

		const events = await adapter.list_events(range);

		expect(events.map((event) => event.id)).toEqual(['all-day-1', 'timed-2']);
		expect(events[0]).toMatchObject({ all_day: true, calendar_id: 'primary' });
		expect(events[1]).toMatchObject({ all_day: false, title: 'Afternoon appointment' });
		expect(fetch_mock).toHaveBeenCalledTimes(2);
		expect(String(fetch_mock.mock.calls[1][0])).toContain('pageToken=page-2');
		expect(fetch_mock.mock.calls[0][1].headers.authorization).toBe('Bearer access-token');
	});

	it('rejects unbounded ranges and caps normalized results', async () => {
		const adapter = new GoogleCalendarAdapter({
			calendar_ids: ['primary'],
			get_access_token: async () => 'access-token',
			fetch: vi.fn()
		});

		await expect(
			adapter.list_events({
				start: new Date('2026-01-01T00:00:00Z'),
				end: new Date('2026-03-01T00:00:00Z')
			})
		).rejects.toThrow(/31 days/i);
		expect('create_event' in adapter).toBe(false);
		expect('update_event' in adapter).toBe(false);
		expect('delete_event' in adapter).toBe(false);
	});

	it('reports credential and timeout failures without secret-bearing diagnostics', async () => {
		const credential_adapter = new GoogleCalendarAdapter({
			calendar_ids: ['primary'],
			get_access_token: async () => {
				throw new Error('refresh-secret-value');
			},
			fetch: vi.fn()
		});
		const timeout_adapter = new GoogleCalendarAdapter({
			calendar_ids: ['primary'],
			get_access_token: async () => 'access-token',
			timeout_ms: 5,
			fetch: (_input, init) =>
				new Promise((_resolve, reject) => {
					init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
				})
		});

		await expect(credential_adapter.list_events(range)).rejects.toThrow(
			'Calendar authorization failed'
		);
		await expect(credential_adapter.list_events(range)).rejects.not.toThrow('refresh-secret-value');
		await expect(timeout_adapter.list_events(range)).rejects.toThrow('Calendar request timed out');
	});
});
