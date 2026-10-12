import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const fixture = JSON.parse(
	readFileSync(new URL('./gateway-contract.fixture.json', import.meta.url), 'utf8')
) as {
	version: string;
	endpoint: string;
	subprotocol: string;
	required_methods: string[];
	required_events: string[];
	required_server_requests: string[];
};

describe('probed Hermes contract fixture', () => {
	it('pins every behavior needed by chat recovery and control', () => {
		expect(fixture.version).toBe('0.21.5');
		expect(fixture.endpoint).toBe('/api/ws');
		expect(fixture.subprotocol).toBe('hermes-gateway-v1');
		expect(fixture.required_methods).toEqual(
			expect.arrayContaining([
				'client.capabilities',
				'session.create',
				'session.history',
				'session.events.since',
				'prompt.submit',
				'commands.catalog',
				'command.dispatch',
				'delegation.status',
				'subagent.interrupt',
				'subagent.steer',
				'request.answer',
				'approval.respond'
			])
		);
		expect(fixture.required_events).toContain('request.cancel');
		expect(fixture.required_server_requests).toEqual(['approval', 'clarify']);
	});
});
