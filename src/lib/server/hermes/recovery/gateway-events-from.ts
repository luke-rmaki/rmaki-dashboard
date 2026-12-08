import type { GatewayEvent } from '../gateway';

export function gateway_events_from(value: unknown): GatewayEvent[] {
	if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
	const events = (value as Record<string, unknown>).events;
	if (!Array.isArray(events)) return [];
	return events.filter((entry): entry is GatewayEvent => {
		if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false;
		const candidate = entry as Record<string, unknown>;
		return (
			typeof candidate.type === 'string' &&
			Boolean(candidate.payload) &&
			typeof candidate.payload === 'object' &&
			!Array.isArray(candidate.payload)
		);
	});
}
