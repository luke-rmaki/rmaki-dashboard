import { describe, expect, it } from 'vitest';
import { create_notification_repository } from './create-notification-repository';
import { delivery_key } from './delivery-key';
import { invalid_notification_request } from './endpoint/invalid-notification-request';
import { notification_json } from './endpoint/notification-json';
import { notification_subscription_response } from './endpoint/notification-subscription-response';
import { parse_notification_json } from './endpoint/parse-notification-json';
import { public_status } from './public-status';
import { push_status_code } from './push-status-code';
import { to_stored_subscription } from './to-stored-subscription';

describe('notification service and endpoint helper module boundaries', () => {
	it('exports each selected helper from its destination module', () => {
		expect(create_notification_repository).toBeTypeOf('function');
		expect(delivery_key('trigger-1', 'subscription-1')).toBe(
			'notification-delivery:subscription-1:trigger-1'
		);
		expect(invalid_notification_request).toBeTypeOf('function');
		expect(notification_json).toBeTypeOf('function');
		expect(notification_subscription_response).toBeTypeOf('function');
		expect(parse_notification_json).toBeTypeOf('function');
		expect(public_status).toBeTypeOf('function');
		expect(push_status_code).toBeTypeOf('function');
		expect(to_stored_subscription).toBeTypeOf('function');
	});
});
