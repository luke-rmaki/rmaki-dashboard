import { describe, expect, it } from 'vitest';
import { create_browser_notification_client } from './create-browser-notification-client';
import { decode_vapid_key } from './decode-vapid-key';
import { normalize_browser_subscription } from './normalize-browser-subscription';
import { normalize_status } from './normalize-status';

describe('browser notification helper module boundaries', () => {
	it('exports each selected helper from its destination module', () => {
		expect(create_browser_notification_client).toBeTypeOf('function');
		expect(decode_vapid_key).toBeTypeOf('function');
		expect(normalize_browser_subscription).toBeTypeOf('function');
		expect(normalize_status).toBeTypeOf('function');
	});
});
