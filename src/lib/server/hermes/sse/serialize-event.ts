import type { SequencedGatewayEvent } from '../event-broker';
import { encoder } from './encoder';

export function serialize_event(sequenced_event: SequencedGatewayEvent): Uint8Array {
	const event_name = /^[A-Za-z0-9._-]+$/.test(sequenced_event.event.type)
		? sequenced_event.event.type
		: 'gateway.event';
	return encoder.encode(
		`id: ${sequenced_event.id}\nevent: ${event_name}\ndata: ${JSON.stringify(sequenced_event.event.payload)}\n\n`
	);
}
