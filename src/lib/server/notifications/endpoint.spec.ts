import { describe, expect, it, vi } from 'vitest';
import { notification_subscription_response, type NotificationEndpointService } from './endpoint';

const service: NotificationEndpointService = {
	subscribe: vi.fn(() => ({
		id: 'device-1',
		status: 'active' as const,
		preferences: { hermes: true, calendar: true, twos: true, sync_failures: true },
		last_success_at: undefined,
		last_failure_at: undefined,
		last_error_code: undefined
	})),
	get_status: vi.fn(),
	update_preferences: vi.fn(),
	disable: vi.fn()
};

function request(body: unknown) {
	return new Request('https://dashboard.test/api/notifications/subscription', {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify(body)
	});
}

describe('notification subscription endpoint', () => {
	it('rejects subscription attempts without explicit granted permission', async () => {
		const response = await notification_subscription_response(
			request({
				permission: 'default',
				subscription: {
					endpoint: 'https://push.example.test/opaque',
					keys: { p256dh: 'key', auth: 'auth' }
				},
				preferences: { hermes: true, calendar: true, twos: true, sync_failures: true }
			}),
			service,
			'public-vapid-key'
		);

		expect(response.status).toBe(422);
		expect(service.subscribe).not.toHaveBeenCalled();
	});

	it('normalizes a valid browser subscription and never returns private subscription material', async () => {
		const response = await notification_subscription_response(
			request({
				permission: 'granted',
				subscription: {
					endpoint: 'https://push.example.test/opaque',
					keys: { p256dh: 'key-material', auth: 'auth-material' }
				},
				preferences: { hermes: true, calendar: false, twos: true, sync_failures: true }
			}),
			service,
			'public-vapid-key'
		);
		const text = await response.text();

		expect(response.status).toBe(201);
		expect(response.headers.get('cache-control')).toBe('private, no-store');
		expect(service.subscribe).toHaveBeenCalledWith({
			permission: 'granted',
			endpoint: 'https://push.example.test/opaque',
			p256dh: 'key-material',
			auth: 'auth-material',
			preferences: { hermes: true, calendar: false, twos: true, sync_failures: true }
		});
		expect(text).not.toContain('push.example.test');
		expect(text).not.toContain('key-material');
		expect(text).not.toContain('auth-material');
	});

	it('returns only the public VAPID key before a device subscribes', async () => {
		const response = await notification_subscription_response(
			new Request('https://dashboard.test/api/notifications/subscription'),
			service,
			'public-vapid-key'
		);

		expect(await response.json()).toEqual({ public_key: 'public-vapid-key' });
	});
});
