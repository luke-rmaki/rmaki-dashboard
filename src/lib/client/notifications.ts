export type NotificationPreferences = {
	hermes: boolean;
	calendar: boolean;
	twos: boolean;
	sync_failures: boolean;
};

export type NotificationDeviceStatus = {
	state: 'idle' | 'denied' | 'active' | 'disabled' | 'unavailable';
	id?: string;
	preferences?: NotificationPreferences;
	last_success_at?: string | null;
	last_failure_at?: string | null;
	last_error_code?: string | null;
};

type BrowserSubscription = {
	endpoint: string;
	keys: { p256dh: string; auth: string };
};

export type NotificationClientBoundary = {
	permission(): NotificationPermission;
	request_permission(): Promise<NotificationPermission>;
	get_subscription(): Promise<BrowserSubscription | undefined>;
	subscribe(application_server_key: Uint8Array): Promise<BrowserSubscription>;
	unsubscribe(): Promise<boolean>;
	fetch: typeof fetch;
	storage: {
		get(key: string): string | undefined;
		set(key: string, value: string): void;
		remove(key: string): void;
	};
};

const device_key = 'notification-device-id';
const endpoint = '/api/notifications/subscription';

export class NotificationClient {
	constructor(private readonly boundary: NotificationClientBoundary) {}

	async load(): Promise<NotificationDeviceStatus> {
		if (this.boundary.permission() === 'denied') return { state: 'denied' };
		const id = this.boundary.storage.get(device_key);
		if (!id) return { state: 'idle' };
		try {
			const response = await this.boundary.fetch(`${endpoint}?device_id=${encodeURIComponent(id)}`);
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
			const key_response = await this.boundary.fetch(endpoint);
			if (!key_response.ok) return { state: 'unavailable' };
			const key_body = (await key_response.json()) as { public_key?: unknown };
			if (typeof key_body.public_key !== 'string') return { state: 'unavailable' };
			const subscription =
				(await this.boundary.get_subscription()) ??
				(await this.boundary.subscribe(decode_vapid_key(key_body.public_key)));
			const response = await this.boundary.fetch(endpoint, {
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
			const response = await this.boundary.fetch(endpoint, {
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
				await this.boundary.fetch(endpoint, {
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

export function create_browser_notification_client(): NotificationClient | undefined {
	if (
		typeof window === 'undefined' ||
		!('Notification' in window) ||
		!('serviceWorker' in navigator) ||
		!('PushManager' in window)
	) {
		return undefined;
	}
	return new NotificationClient({
		permission: () => Notification.permission,
		request_permission: () => Notification.requestPermission(),
		get_subscription: async () =>
			normalize_browser_subscription(
				await (await navigator.serviceWorker.ready).pushManager.getSubscription()
			),
		subscribe: async (application_server_key) =>
			normalize_browser_subscription(
				await (
					await navigator.serviceWorker.ready
				).pushManager.subscribe({
					userVisibleOnly: true,
					applicationServerKey: Uint8Array.from(application_server_key).buffer
				})
			)!,
		unsubscribe: async () =>
			(await (await navigator.serviceWorker.ready).pushManager.getSubscription())?.unsubscribe() ??
			true,
		fetch: window.fetch.bind(window),
		storage: {
			get: (key) => localStorage.getItem(key) ?? undefined,
			set: (key, value) => localStorage.setItem(key, value),
			remove: (key) => localStorage.removeItem(key)
		}
	});
}

function normalize_browser_subscription(
	subscription: PushSubscription | null
): BrowserSubscription | undefined {
	if (!subscription) return undefined;
	const json = subscription.toJSON();
	if (!json.endpoint || !json.keys?.p256dh || !json.keys.auth) return undefined;
	return { endpoint: json.endpoint, keys: { p256dh: json.keys.p256dh, auth: json.keys.auth } };
}

function normalize_status(value: unknown): NotificationDeviceStatus {
	if (!value || typeof value !== 'object') return { state: 'unavailable' };
	const record = value as Record<string, unknown>;
	if (record.status !== 'active' && record.status !== 'disabled') return { state: 'unavailable' };
	return {
		state: record.status,
		id: typeof record.id === 'string' ? record.id : undefined,
		preferences: record.preferences as NotificationPreferences,
		last_success_at: typeof record.last_success_at === 'string' ? record.last_success_at : null,
		last_failure_at: typeof record.last_failure_at === 'string' ? record.last_failure_at : null,
		last_error_code: typeof record.last_error_code === 'string' ? record.last_error_code : null
	};
}

function decode_vapid_key(value: string): Uint8Array {
	const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
	const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
	const raw = atob(padded);
	return Uint8Array.from(raw, (character) => character.charCodeAt(0));
}
