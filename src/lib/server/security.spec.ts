import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import type { ServerConfig } from './config';
import {
	BoundaryError,
	assert_request_boundary,
	apply_security_headers,
	read_validated_json,
	redact_secrets
} from './security';

const security_config = {
	allowed_hosts: ['localhost', 'pi2.example.ts.net'],
	allowed_origins: ['https://pi2.example.ts.net'],
	trusted_proxy_hops: 0
} as ServerConfig;

describe('request boundary security', () => {
	it('rejects an unapproved host', () => {
		const request = new Request('https://evil.example/api/test', {
			headers: { host: 'evil.example' }
		});

		expect(() => assert_request_boundary(request, security_config)).toThrowError(
			expect.objectContaining({ status: 400, code: 'INVALID_HOST' })
		);
	});

	it('rejects a state-changing request without an approved origin', () => {
		const request = new Request('https://pi2.example.ts.net/api/test', {
			method: 'POST',
			headers: { host: 'pi2.example.ts.net', origin: 'https://evil.example' }
		});

		expect(() => assert_request_boundary(request, security_config)).toThrowError(
			expect.objectContaining({ status: 403, code: 'INVALID_ORIGIN' })
		);
	});

	it('accepts a same-origin state-changing request', () => {
		const request = new Request('https://pi2.example.ts.net/api/test', {
			method: 'POST',
			headers: { host: 'pi2.example.ts.net', origin: 'https://pi2.example.ts.net' }
		});

		expect(() => assert_request_boundary(request, security_config)).not.toThrow();
	});

	it('rejects a body larger than the configured limit before parsing', async () => {
		const request = new Request('https://pi2.example.ts.net/api/test', {
			method: 'POST',
			headers: { 'content-type': 'application/json', 'content-length': '100' },
			body: JSON.stringify({ value: 'small' })
		});

		await expect(read_validated_json(request, z.object({ value: z.string() }), 32)).rejects.toEqual(
			expect.objectContaining({ status: 413, code: 'PAYLOAD_TOO_LARGE' })
		);
	});

	it('returns a generic validation error for malformed input', async () => {
		const request = new Request('https://pi2.example.ts.net/api/test', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ value: 7 })
		});

		await expect(read_validated_json(request, z.object({ value: z.string() }))).rejects.toEqual(
			expect.objectContaining({ status: 422, code: 'INVALID_INPUT', message: 'Invalid input' })
		);
	});
});

describe('response and log security', () => {
	it('applies browser hardening headers', () => {
		const response = apply_security_headers(new Response('ok'));

		expect(response.headers.get('content-security-policy')).toBeNull();
		expect(response.headers.get('x-frame-options')).toBe('DENY');
		expect(response.headers.get('x-content-type-options')).toBe('nosniff');
	});

	it('redacts every configured secret from diagnostics', () => {
		const message = redact_secrets('token alpha and secret beta', ['alpha', 'beta']);

		expect(message).toBe('token [REDACTED] and secret [REDACTED]');
	});

	it('uses a typed boundary error without an internal stack response', () => {
		const error = new BoundaryError(403, 'INVALID_ORIGIN', 'Origin is not allowed');

		expect(error).toMatchObject({ status: 403, code: 'INVALID_ORIGIN' });
		expect(JSON.stringify(error.to_public_error())).not.toContain('stack');
	});
});
