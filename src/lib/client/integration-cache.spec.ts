import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { open_integration_cache } from './integration-cache';

describe('IntegrationCache', () => {
	it('persists normalized integration data across close and reopen', async () => {
		const name = `rmaki-integration-${crypto.randomUUID()}`;
		const first = await open_integration_cache(name);
		await first.put({
			key: 'calendar:week',
			payload: { events: [{ id: 'event-1', title: 'Appointment' }] },
			fetched_at: '2026-10-08T09:00:00Z'
		});
		first.close();

		const reopened = await open_integration_cache(name);
		expect(await reopened.get('calendar:week')).toMatchObject({
			payload: { events: [{ title: 'Appointment' }] },
			fetched_at: '2026-10-08T09:00:00Z'
		});
		reopened.close();
	});
});
