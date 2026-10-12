import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const port = await available_port();
const origin = `http://127.0.0.1:${port}`;
const test_env = Object.fromEntries(
	readFileSync('.env.test', 'utf8')
		.split('\n')
		.filter((line) => line && !line.startsWith('#'))
		.map((line) => {
			const separator = line.indexOf('=');
			return [line.slice(0, separator), line.slice(separator + 1)];
		})
);
const server = spawn(process.execPath, ['build'], {
	env: {
		...process.env,
		...test_env,
		HOST: '127.0.0.1',
		PORT: String(port),
		APP_ALLOWED_HOSTS: '127.0.0.1',
		APP_ALLOWED_ORIGINS: origin
	},
	stdio: ['ignore', 'pipe', 'pipe']
});
let server_error = '';
server.stderr.on('data', (chunk) => (server_error += chunk.toString()));

const browser = await chromium.launch({ headless: true });
try {
	await wait_for_server(`${origin}/calendar`);
	const context = await browser.newContext({ serviceWorkers: 'allow' });
	const page = await context.newPage();
	page.on('pageerror', (error) => process.stderr.write(`Browser error: ${error.message}\n`));
	const calendar_route = '**/api/calendar*';
	await page.route(calendar_route, async (route) => {
		await route.fulfill({
			contentType: 'application/json',
			body: JSON.stringify({
				events: [
					{
						id: 'offline-event',
						calendar_id: 'primary',
						title: 'Offline family appointment',
						start: '2026-10-09T10:00:00Z',
						end: '2026-10-09T11:00:00Z',
						all_day: false
					}
				],
				freshness: {
					status: 'current',
					source: 'google_calendar',
					fetched_at: '2026-10-08T09:00:00Z'
				}
			})
		});
	});
	await page.goto(`${origin}/calendar`);
	try {
		await page.getByText('Offline family appointment').waitFor();
	} catch (error) {
		process.stderr.write(`${await page.locator('body').innerText()}\n`);
		throw error;
	}
	await page.evaluate(async () => navigator.serviceWorker.ready);
	await page.reload();
	await page.getByText('Offline family appointment').waitFor();
	await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
	const cached_urls = await page.evaluate(async () => {
		const urls = [];
		for (const name of await caches.keys()) {
			for (const request of await (await caches.open(name)).keys()) urls.push(request.url);
		}
		return urls;
	});
	if (cached_urls.some((url) => new URL(url).pathname.startsWith('/api/'))) {
		throw new Error('Service worker cached an API response');
	}

	await page.unroute(calendar_route);
	await context.setOffline(true);
	await page.reload({ waitUntil: 'domcontentloaded' });
	await page.getByText('Offline family appointment').waitFor();
	await page.getByText(/Showing cached calendar data/i).waitFor();
	console.log(
		'Offline application shell loaded normalized cached Calendar data with a stale label'
	);
	console.log(`Cache inspection passed: ${cached_urls.length} shell assets, 0 API responses`);
	await context.close();
} finally {
	await browser.close();
	server.kill('SIGTERM');
	await new Promise((resolve) => server.once('exit', resolve));
	if (server.exitCode && server.exitCode !== 0 && server.exitCode !== 143) {
		process.stderr.write(server_error);
	}
}

async function available_port() {
	return new Promise((resolve, reject) => {
		const probe = createServer();
		probe.once('error', reject);
		probe.listen(0, '127.0.0.1', () => {
			const address = probe.address();
			const port = typeof address === 'object' && address ? address.port : undefined;
			probe.close(() => (port ? resolve(port) : reject(new Error('No free port'))));
		});
	});
}

async function wait_for_server(url) {
	const deadline = Date.now() + 15_000;
	while (Date.now() < deadline) {
		try {
			const response = await fetch(url);
			if (response.ok) return;
		} catch {
			// Retry until the adapter-node server binds.
		}
		await new Promise((resolve) => setTimeout(resolve, 100));
	}
	throw new Error(`Production server did not start: ${server_error}`);
}
