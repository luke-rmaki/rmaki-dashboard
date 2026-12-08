import { z } from 'zod';
import type { NotificationPreferences } from '../service-types';
import { invalid_notification_request } from './invalid-notification-request';
import { notification_json, private_headers } from './notification-json';
import { parse_notification_json } from './parse-notification-json';
import { device_id_schema, preferences_schema, subscribe_schema } from './schemas';
import type { NotificationEndpointService } from './types';

export async function notification_subscription_response(
	request: Request,
	service: NotificationEndpointService,
	public_vapid_key: string
): Promise<Response> {
	const url = new URL(request.url);
	if (request.method === 'GET') {
		const raw_device_id = url.searchParams.get('device_id');
		if (!raw_device_id) return notification_json({ public_key: public_vapid_key });
		const device_id = device_id_schema.safeParse(raw_device_id);
		if (!device_id.success) return invalid_notification_request();
		const status = service.get_status(device_id.data);
		return status
			? notification_json(status)
			: notification_json({ error: { code: 'NOT_FOUND' } }, 404);
	}

	if (request.method === 'POST') {
		const body = await parse_notification_json(request);
		const parsed = subscribe_schema.safeParse(body);
		if (!parsed.success) return invalid_notification_request();
		try {
			return notification_json(
				service.subscribe({
					permission: parsed.data.permission,
					endpoint: parsed.data.subscription.endpoint,
					p256dh: parsed.data.subscription.keys.p256dh,
					auth: parsed.data.subscription.keys.auth,
					preferences: parsed.data.preferences
				}),
				201
			);
		} catch {
			return invalid_notification_request();
		}
	}

	if (request.method === 'PATCH') {
		const body = await parse_notification_json(request);
		const parsed = z
			.object({ device_id: device_id_schema, preferences: preferences_schema })
			.strict()
			.safeParse(body);
		if (!parsed.success) return invalid_notification_request();
		const status = service.update_preferences(
			parsed.data.device_id,
			parsed.data.preferences as NotificationPreferences
		);
		return status
			? notification_json(status)
			: notification_json({ error: { code: 'NOT_FOUND' } }, 404);
	}

	if (request.method === 'DELETE') {
		const body = await parse_notification_json(request);
		const parsed = z.object({ device_id: device_id_schema }).strict().safeParse(body);
		if (!parsed.success) return invalid_notification_request();
		service.disable(parsed.data.device_id);
		return new Response(null, { status: 204, headers: private_headers });
	}

	return notification_json({ error: { code: 'METHOD_NOT_ALLOWED' } }, 405);
}
