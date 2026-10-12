import { describe, expect, it, vi } from 'vitest';
import { NotificationClient, type NotificationClientBoundary } from './notifications';

function boundary(permission: NotificationPermission): NotificationClientBoundary {
	const values = new Map<string, string>();
	return {
		permission: () => permission,
		request_permission: vi.fn().mockResolvedValue(permission),
		get_subscription: vi.fn().mockResolvedValue(undefined),
		subscribe: vi.fn().mockResolvedValue({
			endpoint: 'https://push.example.test/opaque',
			keys: { p256dh: 'key', auth: 'auth' }
		}),
		unsubscribe: vi.fn().mockResolvedValue(true),
		fetch: vi.fn(),
		storage: {
			get: (key) => values.get(key),
			set: (key, value) => values.set(key, value),
			remove: (key) => values.delete(key)
		}
	};
}

const preferences = { hermes: true, calendar: true, twos: true, sync_failures: true };

describe('NotificationClient', () => {
	it('does not subscribe or call the server when permission is denied', async () => {
		const denied = boundary('denied');
		const client = new NotificationClient(denied);

		expect(await client.enable(preferences)).toEqual({ state: 'denied' });
		expect(denied.subscribe).not.toHaveBeenCalled();
		expect(denied.fetch).not.toHaveBeenCalled();
	});

	it('requests permission from an explicit call and stores only the returned device id', async () => {
		const granted = boundary('granted');
		vi.mocked(granted.fetch)
			.mockResolvedValueOnce(new Response(JSON.stringify({ public_key: 'AQID' })))
			.mockResolvedValueOnce(
				new Response(JSON.stringify({ id: 'device-1', status: 'active', preferences }), {
					status: 201
				})
			);
		const client = new NotificationClient(granted);

		expect(await client.enable(preferences)).toMatchObject({ state: 'active', id: 'device-1' });
		expect(granted.request_permission).toHaveBeenCalledOnce();
		expect(granted.subscribe).toHaveBeenCalledWith(new Uint8Array([1, 2, 3]));
		expect(JSON.parse(String(vi.mocked(granted.fetch).mock.calls[1][1]?.body))).toEqual({
			permission: 'granted',
			subscription: {
				endpoint: 'https://push.example.test/opaque',
				keys: { p256dh: 'key', auth: 'auth' }
			},
			preferences
		});
		expect(granted.storage.get('notification-device-id')).toBe('device-1');
	});

	it('persists category opt-out for the current device', async () => {
		const active = boundary('granted');
		active.storage.set('notification-device-id', 'device-1');
		vi.mocked(active.fetch).mockResolvedValue(
			new Response(
				JSON.stringify({
					id: 'device-1',
					status: 'active',
					preferences: { ...preferences, calendar: false }
				})
			)
		);
		const client = new NotificationClient(active);

		await client.update_preferences({ ...preferences, calendar: false });
		expect(JSON.parse(String(vi.mocked(active.fetch).mock.calls[0][1]?.body))).toEqual({
			device_id: 'device-1',
			preferences: { ...preferences, calendar: false }
		});
	});
});
