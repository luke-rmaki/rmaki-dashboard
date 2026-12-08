import type { RequestHandler } from './$types';
import { notification_subscription_response } from '../../../../lib/server/notifications/endpoint';
import { notification_service } from '../../../../lib/server/notifications/runtime';
import { server_config } from '../../../../lib/server/runtime';

const handle: RequestHandler = ({ request }) =>
	notification_subscription_response(request, notification_service, server_config.vapid.public_key);

export const GET = handle;
export const POST = handle;
export const PATCH = handle;
export const DELETE = handle;
