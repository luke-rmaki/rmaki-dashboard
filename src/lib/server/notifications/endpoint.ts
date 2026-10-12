import { z } from 'zod';
import type { NotificationPreferences, NotificationService } from './service';

const preferences_schema = z
	.object({
		hermes: z.boolean(),
		calendar: z.boolean(),
		twos: z.boolean(),
		sync_failures: z.boolean()
	})
	.strict();

const subscribe_schema = z
	.object({
		permission: z.literal('granted'),
		subscription: z
			.object({
				endpoint: z
					.string()
					.url()
					.max(4_096)
					.refine((value) => new URL(value).protocol === 'https:'),
				keys: z
					.object({
						p256dh: z.string().min(1).max(2_048),
						auth: z.string().min(1).max(2_048)
					})
					.strict()
			})
			.strict(),
		preferences: preferences_schema
	})
	.strict();

const device_id_schema = z.string().uuid();

export type NotificationEndpointService = Pick<
	NotificationService,
	'subscribe' | 'get_status' | 'update_preferences' | 'disable'
>;

export async function notification_subscription_response(
	request: Request,
	service: NotificationEndpointService,
	public_vapid_key: string
): Promise<Response> {
	const url = new URL(request.url);
	if (request.method === 'GET') {
		const raw_device_id = url.searchParams.get('device_id');
		if (!raw_device_id) return json({ public_key: public_vapid_key });
		const device_id = device_id_schema.safeParse(raw_device_id);
		if (!device_id.success) return invalid_request();
		const status = service.get_status(device_id.data);
		return status ? json(status) : json({ error: { code: 'NOT_FOUND' } }, 404);
	}

	if (request.method === 'POST') {
		const body = await parse_json(request);
		const parsed = subscribe_schema.safeParse(body);
		if (!parsed.success) return invalid_request();
		try {
			return json(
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
			return invalid_request();
		}
	}

	if (request.method === 'PATCH') {
		const body = await parse_json(request);
		const parsed = z
			.object({ device_id: device_id_schema, preferences: preferences_schema })
			.strict()
			.safeParse(body);
		if (!parsed.success) return invalid_request();
		const status = service.update_preferences(
			parsed.data.device_id,
			parsed.data.preferences as NotificationPreferences
		);
		return status ? json(status) : json({ error: { code: 'NOT_FOUND' } }, 404);
	}

	if (request.method === 'DELETE') {
		const body = await parse_json(request);
		const parsed = z.object({ device_id: device_id_schema }).strict().safeParse(body);
		if (!parsed.success) return invalid_request();
		service.disable(parsed.data.device_id);
		return new Response(null, { status: 204, headers: private_headers });
	}

	return json({ error: { code: 'METHOD_NOT_ALLOWED' } }, 405);
}

const private_headers = { 'cache-control': 'private, no-store' };

function json(body: unknown, status = 200): Response {
	return Response.json(body, { status, headers: private_headers });
}

async function parse_json(request: Request): Promise<unknown> {
	try {
		return await request.json();
	} catch {
		return undefined;
	}
}

function invalid_request(): Response {
	return json(
		{ error: { code: 'INVALID_NOTIFICATION_REQUEST', message: 'Invalid notification request' } },
		422
	);
}
