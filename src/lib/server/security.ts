import { z } from 'zod';
import type { ServerConfig } from './config';

const mutating_methods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const default_payload_limit = 64 * 1024;

export class BoundaryError extends Error {
	constructor(
		public readonly status: number,
		public readonly code: string,
		message: string
	) {
		super(message);
		this.name = 'BoundaryError';
	}

	to_public_error(): { error: { code: string; message: string } } {
		return { error: { code: this.code, message: this.message } };
	}
}

function request_hostname(request: Request): string {
	const host_header = request.headers.get('host');
	if (!host_header) return new URL(request.url).hostname.toLowerCase();
	try {
		return new URL(`http://${host_header}`).hostname.toLowerCase();
	} catch {
		throw new BoundaryError(400, 'INVALID_HOST', 'Invalid request host');
	}
}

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

async function read_bounded_text(request: Request, max_bytes: number): Promise<string> {
	const content_length = request.headers.get('content-length');
	if (content_length) {
		const declared_bytes = Number(content_length);
		if (!Number.isFinite(declared_bytes) || declared_bytes < 0) {
			throw new BoundaryError(400, 'INVALID_CONTENT_LENGTH', 'Invalid content length');
		}
		if (declared_bytes > max_bytes) {
			throw new BoundaryError(413, 'PAYLOAD_TOO_LARGE', 'Payload is too large');
		}
	}

	if (!request.body) throw new BoundaryError(400, 'MISSING_BODY', 'Request body is required');
	const reader = request.body.getReader();
	const chunks: Uint8Array[] = [];
	let total_bytes = 0;
	while (true) {
		const { done, value } = await reader.read();
		if (done) break;
		total_bytes += value.byteLength;
		if (total_bytes > max_bytes) {
			await reader.cancel();
			throw new BoundaryError(413, 'PAYLOAD_TOO_LARGE', 'Payload is too large');
		}
		chunks.push(value);
	}

	const joined_bytes = new Uint8Array(total_bytes);
	let write_offset = 0;
	for (const chunk of chunks) {
		joined_bytes.set(chunk, write_offset);
		write_offset += chunk.byteLength;
	}
	return new TextDecoder('utf-8', { fatal: true }).decode(joined_bytes);
}

export async function read_validated_json<T>(
	request: Request,
	schema: z.ZodType<T>,
	max_bytes = default_payload_limit
): Promise<T> {
	const content_type = request.headers.get('content-type')?.split(';', 1)[0]?.trim();
	if (content_type !== 'application/json') {
		throw new BoundaryError(415, 'INVALID_CONTENT_TYPE', 'Content type must be application/json');
	}

	let raw_value: unknown;
	try {
		raw_value = JSON.parse(await read_bounded_text(request, max_bytes));
	} catch (error) {
		if (error instanceof BoundaryError) throw error;
		throw new BoundaryError(400, 'INVALID_JSON', 'Invalid JSON');
	}

	const parsed_result = schema.safeParse(raw_value);
	if (!parsed_result.success) {
		throw new BoundaryError(422, 'INVALID_INPUT', 'Invalid input');
	}
	return parsed_result.data;
}

export function apply_security_headers(response: Response): Response {
	response.headers.set('cross-origin-opener-policy', 'same-origin');
	response.headers.set('cross-origin-resource-policy', 'same-origin');
	response.headers.set('permissions-policy', 'camera=(), geolocation=(), microphone=()');
	response.headers.set('referrer-policy', 'no-referrer');
	response.headers.set('strict-transport-security', 'max-age=31536000; includeSubDomains');
	response.headers.set('x-content-type-options', 'nosniff');
	response.headers.set('x-frame-options', 'DENY');
	return response;
}

export function redact_secrets(message: string, secrets: Array<string | undefined>): string {
	let redacted_message = message;
	const present_secrets = secrets
		.filter((secret): secret is string => Boolean(secret))
		.sort((left, right) => right.length - left.length);
	for (const secret of present_secrets) {
		redacted_message = redacted_message.replaceAll(secret, '[REDACTED]');
	}
	return redacted_message;
}

export async function with_timeout<T>(
	operation: (signal: AbortSignal) => Promise<T>,
	timeout_ms: number
): Promise<T> {
	const abort_controller = new AbortController();
	const timeout_handle = setTimeout(() => abort_controller.abort(), timeout_ms);
	try {
		return await operation(abort_controller.signal);
	} finally {
		clearTimeout(timeout_handle);
	}
}

export function boundary_error_response(error: unknown): Response {
	if (error instanceof BoundaryError) {
		return Response.json(error.to_public_error(), { status: error.status });
	}
	return Response.json(
		{ error: { code: 'INTERNAL_ERROR', message: 'The request could not be completed' } },
		{ status: 500 }
	);
}
