import type { GatewayEvent } from './gateway';

export type SequencedGatewayEvent = {
	id: number;
	event: GatewayEvent;
};

export class HermesEventBroker {
	readonly #listeners = new Set<(event: SequencedGatewayEvent) => void>();
	readonly #buffer: SequencedGatewayEvent[] = [];
	#next_id = 1;

	constructor(private readonly buffer_limit = 1000) {
		if (!Number.isSafeInteger(buffer_limit) || buffer_limit < 1) {
			throw new Error('Event buffer limit must be a positive integer');
		}
	}

	get subscriber_count(): number {
		return this.#listeners.size;
	}

	publish(event: GatewayEvent): number {
		const sequenced_event = { id: this.#next_id, event };
		this.#next_id += 1;
		this.#buffer.push(sequenced_event);
		if (this.#buffer.length > this.buffer_limit) this.#buffer.shift();
		for (const listener of this.#listeners) listener(sequenced_event);
		return sequenced_event.id;
	}

	subscribe(after_id: number, listener: (event: SequencedGatewayEvent) => void): () => void {
		for (const event of this.#buffer) {
			if (event.id > after_id) listener(event);
		}
		this.#listeners.add(listener);
		return () => this.#listeners.delete(listener);
	}
}
