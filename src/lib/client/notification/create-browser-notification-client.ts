import { normalize_browser_subscription } from './normalize-browser-subscription';
import { NotificationClient } from './notification-client';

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
