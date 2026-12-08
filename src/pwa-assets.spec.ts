import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const manifest = JSON.parse(
	readFileSync(join(root, 'static/manifest.webmanifest'), 'utf8')
) as Record<string, unknown>;

function png_dimensions(file: string) {
	const bytes = readFileSync(join(root, 'static', file));
	return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

describe('PWA install assets', () => {
	it('defines a standalone scoped application identity with install icons', () => {
		expect(manifest).toMatchObject({
			name: 'Home Dashboard',
			short_name: 'Dashboard',
			start_url: '/',
			scope: '/',
			display: 'standalone',
			theme_color: '#0b6bcb',
			background_color: '#f4f6f8'
		});
		expect(manifest.icons).toEqual([
			expect.objectContaining({ src: '/icon-192.png', sizes: '192x192', purpose: 'any' }),
			expect.objectContaining({ src: '/icon-512.png', sizes: '512x512', purpose: 'any' }),
			expect.objectContaining({
				src: '/icon-maskable-512.png',
				sizes: '512x512',
				purpose: 'maskable'
			})
		]);
	});

	it('ships correctly sized standard, maskable, and Apple icons', () => {
		expect(png_dimensions('icon-192.png')).toEqual({ width: 192, height: 192 });
		expect(png_dimensions('icon-512.png')).toEqual({ width: 512, height: 512 });
		expect(png_dimensions('icon-maskable-512.png')).toEqual({ width: 512, height: 512 });
		expect(png_dimensions('apple-touch-icon.png')).toEqual({ width: 180, height: 180 });
	});
});
