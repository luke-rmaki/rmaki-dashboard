import { describe, expect, it } from 'vitest';
import { canonical_json } from './canonical-json';
import { event_start } from './date-utils/event-start';
import { reminder_date } from './date-utils/reminder-date';
import { hermes_notification_trigger } from './hermes-notification-trigger';

describe('notification scheduler helper module boundaries', () => {
	it('exports each selected helper from its destination module', () => {
		expect(canonical_json).toBeTypeOf('function');
		expect(event_start).toBeTypeOf('function');
		expect(reminder_date).toBeTypeOf('function');
		expect(hermes_notification_trigger).toBeTypeOf('function');
	});
});
