import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HermesService } from './service';

const live_url = process.env.HERMES_TEST_URL;
const live_token = process.env.HERMES_TEST_TOKEN;
const restart_signal = process.env.HERMES_RESTART_SIGNAL;
const live_test = live_url && live_token && restart_signal ? it : it.skip;

async function wait_for(predicate: () => boolean, timeout_ms: number): Promise<void> {
	const deadline = Date.now() + timeout_ms;
	while (!predicate()) {
		if (Date.now() >= deadline) throw new Error('Timed out waiting for Hermes restart state');
		await new Promise((resolve) => setTimeout(resolve, 100));
	}
}

describe('Hermes restart recovery through the development tunnel', () => {
	live_test(
		'never duplicates a prompt accepted immediately before restart',
		async () => {
			const service = new HermesService({
				hermes: {
					gateway_url: live_url!,
					health_url: live_url!.replace(/^ws/, 'http').replace('/api/ws', '/api/health'),
					token: live_token!
				}
			});
			const connection_states: string[] = [];
			const browser_events: string[] = [];
			service.client.on_connection_state((state) => connection_states.push(state));
			service.events.subscribe(0, ({ event }) => browser_events.push(event.type));

			try {
				await service.connect();
				const created = (await service.bridge.create_session()) as Record<string, unknown>;
				const session_id = String(created.session_id ?? created.id ?? '');
				expect(session_id).not.toBe('');
				await service.bridge.open_session(session_id);
				const prompt = `Restart recovery probe ${Date.now()}. Reply with the word recovered.`;
				await service.sessions.submit_prompt(session_id, prompt);
				writeFileSync(restart_signal!, 'restart');

				await wait_for(() => connection_states.includes('disconnected'), 15_000);
				await wait_for(
					() =>
						connection_states.lastIndexOf('connected') >
						connection_states.lastIndexOf('disconnected'),
					25_000
				);
				await new Promise((resolve) => setTimeout(resolve, 1000));

				let history: unknown;
				try {
					history = await service.bridge.get_history(session_id);
				} catch {
					expect(service.sessions.is_uncertain(session_id)).toBe(true);
					expect(browser_events).toContain('gateway.recovery_failed');
					await expect(service.sessions.submit_prompt(session_id, prompt)).rejects.toThrow(
						/uncertain/i
					);
					return;
				}
				const prompt_occurrences = (JSON.stringify(history).match(new RegExp(prompt, 'g')) ?? [])
					.length;
				expect(prompt_occurrences).toBeLessThanOrEqual(1);
				if (service.sessions.is_uncertain(session_id)) {
					await expect(service.sessions.submit_prompt(session_id, prompt)).rejects.toThrow(
						/uncertain/i
					);
				} else {
					expect(prompt_occurrences).toBe(1);
				}
			} finally {
				await service.disconnect();
			}
		},
		50_000
	);
});
