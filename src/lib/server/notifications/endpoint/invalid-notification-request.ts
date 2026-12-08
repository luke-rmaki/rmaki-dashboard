import { notification_json } from './notification-json';

export function invalid_notification_request(): Response {
	return notification_json(
		{ error: { code: 'INVALID_NOTIFICATION_REQUEST', message: 'Invalid notification request' } },
		422
	);
}
