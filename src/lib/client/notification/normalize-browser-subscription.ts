import type { BrowserSubscription } from './types';

export function normalize_browser_subscription(
	subscription: PushSubscription | null
): BrowserSubscription | undefined {
	if (!subscription) return undefined;
	const json = subscription.toJSON();
	if (!json.endpoint || !json.keys?.p256dh || !json.keys.auth) return undefined;
	return { endpoint: json.endpoint, keys: { p256dh: json.keys.p256dh, auth: json.keys.auth } };
}
