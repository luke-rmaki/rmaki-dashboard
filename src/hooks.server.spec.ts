import { describe, expect, it, vi } from 'vitest';
import { handle } from './hooks.server';

function create_event(request: Request) {
	return { request } as Parameters<typeof handle>[0]['event'];
}

describe('server request boundary', () => {
	it('rejects a foreign origin before resolving a state-changing route', async () => {
		const resolve = vi.fn(async () => new Response('resolved'));
		const response = await handle({
			event: create_event(
				new Request('http://localhost:5173/api/test', {
					method: 'POST',
					headers: { host: 'localhost', origin: 'https://evil.example' }
				})
			),
			resolve
		});

		expect(response.status).toBe(403);
		expect(resolve).not.toHaveBeenCalled();
		expect(await response.json()).toEqual({
			error: { code: 'INVALID_ORIGIN', message: 'Origin is not allowed' }
		});
	});

	it('accepts an approved origin and applies security headers', async () => {
		const resolve = vi.fn(async () => new Response('resolved'));
		const response = await handle({
			event: create_event(
				new Request('http://localhost:5173/api/test', {
					method: 'POST',
					headers: { host: 'localhost', origin: 'http://localhost:5173' }
				})
			),
			resolve
		});

		expect(response.status).toBe(200);
		expect(resolve).toHaveBeenCalledOnce();
		expect(response.headers.get('content-security-policy')).toBeNull();
		expect(response.headers.get('x-frame-options')).toBe('DENY');
		expect(response.headers.get('x-request-id')).toMatch(
			/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
		);
	});
});
