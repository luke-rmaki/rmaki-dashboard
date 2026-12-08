const routes = new Set(['/', '/calendar', '/twos', '/settings']);
const categories = new Set(['hermes', 'calendar', 'twos', 'sync_failures']);

type PushPayload = {
	category: string;
	title: string;
	body: string;
	route: string;
	trigger_id: string;
};

export function notification_display(
	value: unknown
): { title: string; options: NotificationOptions } | undefined {
	if (!valid_payload(value)) return undefined;
	return {
		title: value.title,
		options: {
			body: value.body,
			icon: '/icon-192.png',
			badge: '/icon-192.png',
			tag: value.trigger_id,
			data: { route: value.route }
		}
	};
}

export function notification_route(data: unknown): string {
	if (!data || typeof data !== 'object' || !('route' in data)) return '/';
	return typeof data.route === 'string' && routes.has(data.route) ? data.route : '/';
}

function valid_payload(value: unknown): value is PushPayload {
	if (!value || typeof value !== 'object') return false;
	const payload = value as Record<string, unknown>;
	return (
		typeof payload.category === 'string' &&
		categories.has(payload.category) &&
		typeof payload.title === 'string' &&
		payload.title.length > 0 &&
		payload.title.length <= 80 &&
		typeof payload.body === 'string' &&
		payload.body.length <= 160 &&
		typeof payload.route === 'string' &&
		routes.has(payload.route) &&
		typeof payload.trigger_id === 'string' &&
		payload.trigger_id.length > 0 &&
		payload.trigger_id.length <= 256
	);
}
