import { device_key, notification_endpoint } from './constants';
import { decode_vapid_key } from './decode-vapid-key';
import { normalize_status } from './normalize-status';
import type {
	NotificationClientBoundary,
	NotificationDeviceStatus,
	NotificationPreferences
} from './types';

export class NotificationClient {
	constructor(private readonly boundary: NotificationClientBoundary) {}

	async load(): Promise<NotificationDeviceStatus> {
		if (this.boundary.permission() === 'denied') return { state: 'denied' };
		const id = this.boundary.storage.get(device_key);
		if (!id) return { state: 'idle' };
		try {
			const response = await this.boundary.fetch(
				`${notification_endpoint}?device_id=${encodeURIComponent(id)}`
			);
			if (response.status === 404) {
				this.boundary.storage.remove(device_key);
				return { state: 'idle' };
			}
			if (!response.ok) return { state: 'unavailable' };
			return normalize_status(await response.json());
		} catch {
			return { state: 'unavailable' };
		}
	}

	async enable(preferences: NotificationPreferences): Promise<NotificationDeviceStatus> {
		const permission = await this.boundary.request_permission();
		if (permission !== 'granted') return { state: permission === 'denied' ? 'denied' : 'idle' };
		try {
			const key_response = await this.boundary.fetch(notification_endpoint);
			if (!key_response.ok) return { state: 'unavailable' };
			const key_body = (await key_response.json()) as { public_key?: unknown };
			if (typeof key_body.public_key !== 'string') return { state: 'unavailable' };
			const subscription =
				(await this.boundary.get_subscription()) ??
				(await this.boundary.subscribe(decode_vapid_key(key_body.public_key)));
			const response = await this.boundary.fetch(notification_endpoint, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ permission: 'granted', subscription, preferences })
			});
			if (!response.ok) return { state: 'unavailable' };
			const status = normalize_status(await response.json());
			if (status.id) this.boundary.storage.set(device_key, status.id);
			return status;
		} catch {
			return { state: 'unavailable' };
		}
	}

	async update_preferences(
		preferences: NotificationPreferences
	): Promise<NotificationDeviceStatus> {
		const device_id = this.boundary.storage.get(device_key);
		if (!device_id) return { state: 'idle' };
		try {
			const response = await this.boundary.fetch(notification_endpoint, {
				method: 'PATCH',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ device_id, preferences })
			});
			return response.ok ? normalize_status(await response.json()) : { state: 'unavailable' };
		} catch {
			return { state: 'unavailable' };
		}
	}

	async disable(): Promise<NotificationDeviceStatus> {
		const device_id = this.boundary.storage.get(device_key);
		try {
			await this.boundary.unsubscribe();
			if (device_id) {
				await this.boundary.fetch(notification_endpoint, {
					method: 'DELETE',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify({ device_id })
				});
			}
		} finally {
			this.boundary.storage.remove(device_key);
		}
		return { state: 'idle' };
	}
}
