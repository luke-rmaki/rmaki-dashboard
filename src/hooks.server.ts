import { randomUUID } from 'node:crypto';
import type { Handle, ServerInit } from '@sveltejs/kit/hooks';
import { server_config } from './lib/server/runtime';
import { server_diagnostics } from './lib/server/diagnostics';
import {
	apply_security_headers,
	assert_request_boundary,
	boundary_error_response
} from './lib/server/security';

export const init: ServerInit = async () => {
	const { start_notification_scheduler } =
		await import('./lib/server/notifications/scheduler-runtime');
	start_notification_scheduler();
};

export const handle: Handle = async ({ event, resolve }) => {
	const correlation_id = randomUUID();
	const started_at = performance.now();
	let response: Response;
	try {
		assert_request_boundary(event.request, server_config);
		response = apply_security_headers(await resolve(event));
	} catch (error) {
		response = apply_security_headers(boundary_error_response(error));
	}
	response.headers.set('x-request-id', correlation_id);
	server_diagnostics.record(
		'request.completed',
		{
			method: event.request.method,
			status: response.status,
			duration_ms: Math.round(performance.now() - started_at)
		},
		correlation_id
	);
	return response;
};
