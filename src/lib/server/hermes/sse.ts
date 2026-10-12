import type { HermesEventBroker, SequencedGatewayEvent } from './event-broker';

export type HermesEventService = {
	connect(): Promise<void>;
	events: HermesEventBroker;
};

const encoder = new TextEncoder();

function serialize_event(sequenced_event: SequencedGatewayEvent): Uint8Array {
	const event_name = /^[A-Za-z0-9._-]+$/.test(sequenced_event.event.type)
		? sequenced_event.event.type
		: 'gateway.event';
	return encoder.encode(
		`id: ${sequenced_event.id}\nevent: ${event_name}\ndata: ${JSON.stringify(sequenced_event.event.payload)}\n\n`
	);
}

export async function hermes_event_response(
	request: Request,
	service: HermesEventService
): Promise<Response> {
	const cursor_header = request.headers.get('last-event-id') ?? '0';
	const cursor = Number(cursor_header);
	if (!Number.isSafeInteger(cursor) || cursor < 0) {
		return Response.json(
			{ error: { code: 'INVALID_EVENT_CURSOR', message: 'Invalid event cursor' } },
			{ status: 400 }
		);
	}

	try {
		await service.connect();
	} catch {
		return Response.json(
			{ error: { code: 'HERMES_UNAVAILABLE', message: 'Hermes event stream is unavailable' } },
			{ status: 503 }
		);
	}

	let unsubscribe: (() => void) | undefined;
	let heartbeat_handle: ReturnType<typeof setInterval> | undefined;
	const stream = new ReadableStream<Uint8Array>({
		start(controller) {
			unsubscribe = service.events.subscribe(cursor, (event) => {
				controller.enqueue(serialize_event(event));
			});
			heartbeat_handle = setInterval(
				() => controller.enqueue(encoder.encode(': heartbeat\n\n')),
				15_000
			);
		},
		cancel() {
			unsubscribe?.();
			if (heartbeat_handle) clearInterval(heartbeat_handle);
		}
	});

	return new Response(stream, {
		headers: {
			'cache-control': 'no-cache, no-store',
			connection: 'keep-alive',
			'content-type': 'text/event-stream; charset=utf-8',
			'x-accel-buffering': 'no'
		}
	});
}
