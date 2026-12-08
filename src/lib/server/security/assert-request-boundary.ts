import type { ServerConfig } from '../config/types';
import { BoundaryError } from './boundary-error';
import { mutating_methods } from './constants';
import { request_hostname } from './request-hostname';

export function assert_request_boundary(request: Request, config: ServerConfig): void {
	const hostname = request_hostname(request);
	if (!config.allowed_hosts.includes(hostname)) {
		throw new BoundaryError(400, 'INVALID_HOST', 'Invalid request host');
	}

	if (!mutating_methods.has(request.method.toUpperCase())) return;
	const origin = request.headers.get('origin');
	if (!origin || !config.allowed_origins.includes(origin)) {
		throw new BoundaryError(403, 'INVALID_ORIGIN', 'Origin is not allowed');
	}
}
