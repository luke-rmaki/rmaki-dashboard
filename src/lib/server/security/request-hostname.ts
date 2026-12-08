import { BoundaryError } from './boundary-error';

export function request_hostname(request: Request): string {
	const host_header = request.headers.get('host');
	if (!host_header) return new URL(request.url).hostname.toLowerCase();
	try {
		return new URL(`http://${host_header}`).hostname.toLowerCase();
	} catch {
		throw new BoundaryError(400, 'INVALID_HOST', 'Invalid request host');
	}
}
