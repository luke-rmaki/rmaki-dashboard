import { describe, expect, it, vi } from 'vitest';
import { hermes_action_response, type HermesActionService } from './actions';

function create_service(): HermesActionService {
	return {
		connect: vi.fn(async () => undefined),
		answer_interactive_request: vi.fn(() => false),
		bridge: {
			list_sessions: vi.fn(async () => [{ id: 'session-1' }]),
			create_session: vi.fn(),
			resume_session: vi.fn(),
			open_session: vi.fn(),
			close_session: vi.fn(),
			get_session_status: vi.fn(),
			get_history: vi.fn(),
			list_commands: vi.fn(),
			dispatch_command: vi.fn(),
			get_delegation_status: vi.fn(),
			list_subagents: vi.fn(),
			interrupt_subagent: vi.fn(),
			steer_subagent: vi.fn(),
			interrupt_session: vi.fn(),
			answer_request: vi.fn(),
			respond_to_approval: vi.fn(),
			lock_clarification: vi.fn()
		},
		sessions: {
			submit_prompt: vi.fn(),
			recover_session: vi.fn()
		}
	};
}

function json_request(body: unknown) {
	return new Request('https://dashboard.test/api/hermes/actions', {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify(body)
	});
}

describe('Hermes action endpoint core', () => {
	it('dispatches only schema-approved actions', async () => {
		const service = create_service();
		const response = await hermes_action_response(
			json_request({ action: 'list_sessions' }),
			service
		);

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ result: [{ id: 'session-1' }] });
		expect(service.connect).toHaveBeenCalledTimes(1);
	});

	it('rejects unknown actions and oversized payloads before reaching Hermes', async () => {
		const service = create_service();
		const invalid_response = await hermes_action_response(
			json_request({ action: 'delete_everything' }),
			service
		);
		const oversized_response = await hermes_action_response(
			json_request({
				action: 'submit_prompt',
				session_id: 'session-1',
				prompt: 'x'.repeat(20_000)
			}),
			service
		);

		expect(invalid_response.status).toBe(422);
		expect(oversized_response.status).toBe(413);
		expect(service.connect).not.toHaveBeenCalled();
	});
});
