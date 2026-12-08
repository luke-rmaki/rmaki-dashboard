import { describe, expect, it, vi } from 'vitest';
import { twos_response, type TwosEndpointService } from './endpoint';

function json_request(body: unknown) {
	return new Request('https://dashboard.test/api/twos', {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify(body)
	});
}

describe('Twos endpoint', () => {
	it('returns bounded tasks with freshness and private no-store caching', async () => {
		const service: TwosEndpointService = {
			get_tasks: vi.fn(async () => ({
				tasks: [],
				freshness: {
					status: 'current' as const,
					source: 'twos' as const,
					fetched_at: '2026-10-08T09:00:00Z'
				}
			})),
			apply_mutation: vi.fn()
		};
		const response = await twos_response(
			new Request('https://dashboard.test/api/twos?limit=25&completed=false'),
			service
		);

		expect(response.status).toBe(200);
		expect(response.headers.get('cache-control')).toBe('private, no-store');
		expect(service.get_tasks).toHaveBeenCalledWith({ limit: 25, completed: false });
	});

	it('never accepts prohibited deletion operations', async () => {
		const service: TwosEndpointService = { get_tasks: vi.fn(), apply_mutation: vi.fn() };
		const response = await twos_response(
			json_request({
				id: 'mutation-1',
				operation: 'delete_task',
				thing_id: 'thing-1',
				payload: {}
			}),
			service
		);

		expect(response.status).toBe(400);
		expect(service.apply_mutation).not.toHaveBeenCalled();
	});

	it.each([
		['confirmed', 200],
		['conflict', 409],
		['unresolved', 202],
		['failed', 202]
	] as const)(
		'maps %s mutation outcomes without presenting failures as synchronized',
		async (outcome, status) => {
			const service: TwosEndpointService = {
				get_tasks: vi.fn(),
				apply_mutation: vi.fn(async () => ({ outcome, duplicate: false }))
			};
			const response = await twos_response(
				json_request({
					id: 'mutation-1',
					operation: 'update_task',
					thing_id: 'thing-1',
					expected_updated: '2026-10-08T09:00:00Z',
					payload: { completed: true }
				}),
				service
			);

			expect(response.status).toBe(status);
			expect(await response.json()).toMatchObject({ outcome });
		}
	);
});
