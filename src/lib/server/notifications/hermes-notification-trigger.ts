import { createHash } from 'node:crypto';
import type { GatewayEvent } from '../hermes/gateway';
import { canonical_json } from './canonical-json';
import type { NotificationTrigger } from './service';

export function hermes_notification_trigger(event: GatewayEvent): NotificationTrigger | undefined {
	if (event.type !== 'message.complete' && event.type !== 'request.opened') return undefined;
	if (event.type === 'message.complete' && event.payload.role === 'user') return undefined;
	const digest = createHash('sha256')
		.update(canonical_json({ type: event.type, payload: event.payload }))
		.digest('hex')
		.slice(0, 24);
	return { id: `hermes:${event.type}:${digest}`, category: 'hermes', route: '/' };
}
