/// <reference lib="webworker" />

import { version } from '$app/env';
import { assets, immutable, prerendered } from '$app/manifest';
import { resolve } from '$app/paths';
import { notification_display, notification_route } from './lib/client/notification-worker';

const worker = self as unknown as ServiceWorkerGlobalScope;
const cache_prefix = 'rmaki-shell-';
const shell_cache = `${cache_prefix}${version}`;
const shell_assets = [
	...new Set(
		[...immutable, ...assets, ...prerendered]
			.map(({ path }) => resolve(`/${path}`))
			.concat(resolve('/'))
	)
];

worker.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(shell_cache)
			.then((cache) => cache.addAll(shell_assets))
			.then(() => worker.skipWaiting())
	);
});

worker.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(
					keys
						.filter((key) => key.startsWith(cache_prefix) && key !== shell_cache)
						.map((key) => caches.delete(key))
				)
			)
			.then(() => worker.clients.claim())
	);
});

worker.addEventListener('push', (event) => {
	let payload: unknown;
	try {
		payload = event.data?.json();
	} catch {
		return;
	}
	const display = notification_display(payload);
	if (display)
		event.waitUntil(worker.registration.showNotification(display.title, display.options));
});

worker.addEventListener('notificationclick', (event) => {
	event.notification.close();
	const route = resolve(notification_route(event.notification.data));
	event.waitUntil(open_notification_route(route));
});

worker.addEventListener('fetch', (event) => {
	const request = event.request;
	if (request.method !== 'GET') return;
	const url = new URL(request.url);
	if (url.origin !== worker.location.origin || url.pathname.startsWith('/api/')) return;

	if (request.mode === 'navigate') {
		event.respondWith(navigation_response(request));
		return;
	}
	if (shell_assets.includes(url.pathname)) {
		event.respondWith(caches.match(request).then((cached) => cached ?? fetch(request)));
	}
});

async function open_notification_route(route: string): Promise<void> {
	const clients = await worker.clients.matchAll({ type: 'window', includeUncontrolled: true });
	const existing = clients.find((client) => new URL(client.url).origin === worker.location.origin);
	if (existing && 'navigate' in existing) {
		await existing.navigate(route);
		await existing.focus();
		return;
	}
	await worker.clients.openWindow(route);
}

async function navigation_response(request: Request): Promise<Response> {
	const cache = await caches.open(shell_cache);
	try {
		const response = await fetch(request);
		if (response.ok && response.type === 'basic') await cache.put(request, response.clone());
		return response;
	} catch {
		return (await cache.match(request)) ?? (await cache.match('/')) ?? Response.error();
	}
}
