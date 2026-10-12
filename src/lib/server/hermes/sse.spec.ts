import { describe, expect, it } from 'vitest';
import { HermesEventBroker } from './event-broker';
import { hermes_event_response } from './sse';

function decode(value: Uint8Array | undefined): string {
	return new TextDecoder().decode(value);
}

describe('Hermes SSE endpoint core', () => {
	it('resumes after Last-Event-ID and releases a disconnected tab', async () => {
		const broker = new HermesEventBroker();
		const first_id = broker.publish({ type: 'message.delta', payload: { text: 'old' } });
		broker.publish({ type: 'request.opened', payload: { request_id: 'approval-1' } });
		const request = new Request('https://dashboard.test/api/hermes/events', {
			headers: { 'last-event-id': String(first_id) }
		});
		const response = await hermes_event_response(request, {
			connect: async () => undefined,
			events: broker
		});
		const reader = response.body!.getReader();

		const chunk = await reader.read();
		expect(decode(chunk.value)).toContain('id: 2');
		expect(decode(chunk.value)).toContain('event: request.opened');
		expect(broker.subscriber_count).toBe(1);
		await reader.cancel();
		expect(broker.subscriber_count).toBe(0);
	});

	it('rejects an invalid resume cursor', async () => {
		const response = await hermes_event_response(
			new Request('https://dashboard.test/api/hermes/events', {
				headers: { 'last-event-id': 'not-a-number' }
			}),
			{ connect: async () => undefined, events: new HermesEventBroker() }
		);
		expect(response.status).toBe(400);
	});
});
