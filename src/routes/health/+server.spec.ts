import { describe, expect, it } from 'vitest';
import { GET } from './+server';

describe('deployment health endpoint', () => {
	it('returns only a no-store healthy status', async () => {
		const response = await GET({} as Parameters<typeof GET>[0]);

		expect(response.status).toBe(200);
		expect(response.headers.get('cache-control')).toBe('no-store');
		expect(await response.json()).toEqual({ status: 'ok' });
	});
});
