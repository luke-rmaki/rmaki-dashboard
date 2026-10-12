import { describe, expect, it, vi } from 'vitest';
import { HermesEventBroker } from './event-broker';

const event = (type: string) => ({ type, payload: {} });

describe('HermesEventBroker', () => {
	it('replays only events newer than the browser cursor', () => {
		const broker = new HermesEventBroker(4);
		broker.publish(event('first'));
		const second_id = broker.publish(event('second'));
		broker.publish(event('third'));
		const listener = vi.fn();

		broker.subscribe(second_id, listener);

		expect(listener).toHaveBeenCalledTimes(1);
		expect(listener.mock.calls[0][0]).toMatchObject({
			id: second_id + 1,
			event: { type: 'third' }
		});
	});

	it('fans one session event out to multiple tabs and unsubscribes disconnected clients', () => {
		const broker = new HermesEventBroker();
		const first_tab = vi.fn();
		const second_tab = vi.fn();
		const unsubscribe_first = broker.subscribe(0, first_tab);
		broker.subscribe(0, second_tab);

		broker.publish(event('message.delta'));
		unsubscribe_first();
		broker.publish(event('message.complete'));

		expect(first_tab).toHaveBeenCalledTimes(1);
		expect(second_tab).toHaveBeenCalledTimes(2);
		expect(broker.subscriber_count).toBe(1);
	});
});
