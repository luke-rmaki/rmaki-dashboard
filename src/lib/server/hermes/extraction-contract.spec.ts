import { describe, expect, it } from 'vitest';
import { execute_action } from './actions/execute-action';
import { hermes_action_response } from './actions/hermes-action-response';
import { contains_row_id } from './recovery/contains-row-id';
import { gateway_events_from } from './recovery/gateway-events-from';
import { hermes_event_response } from './sse/hermes-event-response';
import { serialize_event } from './sse/serialize-event';

describe('Hermes helper module boundaries', () => {
	it('exports each selected helper from its destination module', () => {
		expect(execute_action).toBeTypeOf('function');
		expect(hermes_action_response).toBeTypeOf('function');
		expect(contains_row_id).toBeTypeOf('function');
		expect(gateway_events_from).toBeTypeOf('function');
		expect(hermes_event_response).toBeTypeOf('function');
		expect(serialize_event).toBeTypeOf('function');
	});
});
