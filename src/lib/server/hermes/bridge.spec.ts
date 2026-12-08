import { describe, expect, it, vi } from 'vitest';
import { HermesBridge } from './bridge';
import type { GatewayRequestClient } from './gateway';

function create_request_client() {
	const request = vi.fn(async (method: string) => ({ method }));
	return {
		client: { request } as unknown as GatewayRequestClient,
		request
	};
}

describe('HermesBridge', () => {
	it('maps session, history, prompt, command, and delegation actions to verified methods', async () => {
		const { client, request } = create_request_client();
		const bridge = new HermesBridge(client);

		await bridge.create_session({ cwd: '/workspace' });
		await bridge.list_sessions();
		await bridge.resume_session('session-1');
		await bridge.open_session('session-1');
		await bridge.get_session_status('session-1');
		await bridge.get_history('session-1');
		await bridge.get_events_since('session-1', 42);
		await bridge.submit_prompt('session-1', 'Hello');
		await bridge.list_commands();
		await bridge.dispatch_command('session-1', '/skills');
		await bridge.get_delegation_status();
		await bridge.list_subagents('session-1');
		await bridge.interrupt_subagent('session-1', 'child-1');
		await bridge.steer_subagent('session-1', 'child-1', 'Focus on tests');
		await bridge.interrupt_session('session-1');
		await bridge.answer_request('request-1', { choice: 'once' });
		await bridge.respond_to_approval('session-1', 'request-1', 'once');
		await bridge.lock_clarification('request-2', 'question-1', 'Production on pi2');
		await bridge.close_session('session-1');

		expect(request.mock.calls.map(([method]) => method)).toEqual([
			'session.create',
			'session.list',
			'session.resume',
			'session.activate',
			'session.status',
			'session.history',
			'session.events.since',
			'prompt.submit',
			'commands.catalog',
			'command.dispatch',
			'delegation.status',
			'subagent.list',
			'subagent.interrupt',
			'subagent.steer',
			'session.interrupt',
			'request.answer',
			'approval.respond',
			'clarify.lock',
			'session.close'
		]);
		expect(request).toHaveBeenCalledWith('session.events.since', {
			session_id: 'session-1',
			last_seen: 42
		});
		expect(request).toHaveBeenCalledWith('prompt.submit', {
			session_id: 'session-1',
			text: 'Hello'
		});
		expect(request).toHaveBeenCalledWith('command.dispatch', {
			session_id: 'session-1',
			name: 'skills',
			arg: ''
		});
		expect(request).toHaveBeenCalledWith('subagent.steer', {
			session_id: 'session-1',
			subagent_id: 'child-1',
			text: 'Focus on tests'
		});
	});

	it('requires stable identifiers and non-empty user input before dispatch', async () => {
		const { client, request } = create_request_client();
		const bridge = new HermesBridge(client);

		expect(() => bridge.submit_prompt('', 'Hello')).toThrow(/session/i);
		expect(() => bridge.submit_prompt('session-1', '   ')).toThrow(/prompt/i);
		expect(() => bridge.interrupt_subagent('session-1', '')).toThrow(/subagent/i);
		expect(request).not.toHaveBeenCalled();
	});
});
