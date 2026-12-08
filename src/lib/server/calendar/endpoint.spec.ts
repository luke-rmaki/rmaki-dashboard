import { describe, expect, it, vi } from 'vitest';
import { calendar_response, type CalendarEndpointService } from './endpoint';

function request(query: string) {
	return new Request(`https://dashboard.test/api/calendar${query}`);
}

describe('calendar endpoint', () => {
	it('returns normalized events with freshness metadata and no-store caching', async () => {
		const service: CalendarEndpointService = {
			get_events: vi.fn(async () => ({
				events: [],
				freshness: {
					status: 'current' as const,
					source: 'google_calendar' as const,
					fetched_at: '2026-10-08T10:00:00.000Z'
				}
			}))
		};
		const response = await calendar_response(
			request('?start=2026-10-08T00%3A00%3A00Z&end=2026-10-10T00%3A00%3A00Z'),
			service
		);

		expect(response.status).toBe(200);
		expect(response.headers.get('cache-control')).toBe('private, no-store');
		expect(await response.json()).toMatchObject({ freshness: { status: 'current' } });
	});

	it('rejects malformed ranges before calling Google', async () => {
		const service: CalendarEndpointService = { get_events: vi.fn() };
		const response = await calendar_response(request('?start=secret&end=bad'), service);

		expect(response.status).toBe(400);
		expect(service.get_events).not.toHaveBeenCalled();
	});

	it('returns a generic unavailable error without credential details', async () => {
		const service: CalendarEndpointService = {
			get_events: vi.fn(async () => {
				throw new Error('google-refresh-token-secret');
			})
		};
		const response = await calendar_response(
			request('?start=2026-10-08T00%3A00%3A00Z&end=2026-10-10T00%3A00%3A00Z'),
			service
		);
		const body = JSON.stringify(await response.json());

		expect(response.status).toBe(503);
		expect(body).not.toContain('google-refresh-token-secret');
	});
});
