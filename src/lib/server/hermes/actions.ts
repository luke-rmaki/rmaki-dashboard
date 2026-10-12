import { z } from 'zod';
import { boundary_error_response, read_validated_json } from '../security';
import type { HermesBridge } from './bridge';
import type { SessionCoordinator } from './session-coordinator';

const stable_id = z.string().trim().min(1).max(256);
const action_schema = z.discriminatedUnion('action', [
	z.object({ action: z.literal('list_sessions') }).strict(),
	z
		.object({
			action: z.literal('create_session'),
			cwd: z.string().trim().min(1).max(1024).optional()
		})
		.strict(),
	z.object({ action: z.literal('resume_session'), session_id: stable_id }).strict(),
	z.object({ action: z.literal('open_session'), session_id: stable_id }).strict(),
	z.object({ action: z.literal('close_session'), session_id: stable_id }).strict(),
	z.object({ action: z.literal('session_status'), session_id: stable_id }).strict(),
	z.object({ action: z.literal('history'), session_id: stable_id }).strict(),
	z
		.object({ action: z.literal('recover'), session_id: stable_id, replay_epoch: stable_id })
		.strict(),
	z
		.object({
			action: z.literal('submit_prompt'),
			session_id: stable_id,
			prompt: z.string().trim().min(1).max(12_000)
		})
		.strict(),
	z.object({ action: z.literal('list_commands'), session_id: stable_id.optional() }).strict(),
	z
		.object({
			action: z.literal('dispatch_command'),
			session_id: stable_id,
			command: z.string().trim().min(1).max(1024)
		})
		.strict(),
	z.object({ action: z.literal('delegation_status') }).strict(),
	z.object({ action: z.literal('list_subagents'), session_id: stable_id }).strict(),
	z
		.object({
			action: z.literal('interrupt_subagent'),
			session_id: stable_id,
			subagent_id: stable_id
		})
		.strict(),
	z
		.object({
			action: z.literal('steer_subagent'),
			session_id: stable_id,
			subagent_id: stable_id,
			instruction: z.string().trim().min(1).max(4000)
		})
		.strict(),
	z.object({ action: z.literal('interrupt_session'), session_id: stable_id }).strict(),
	z
		.object({
			action: z.literal('answer_request'),
			request_id: stable_id,
			result: z.record(z.string(), z.unknown())
		})
		.strict(),
	z
		.object({
			action: z.literal('respond_approval'),
			session_id: stable_id,
			request_id: stable_id,
			choice: z.enum(['once', 'session', 'always', 'deny'])
		})
		.strict(),
	z
		.object({
			action: z.literal('lock_clarification'),
			request_id: stable_id,
			question_id: stable_id,
			answer: z.unknown()
		})
		.strict()
]);

type BridgeActions = Pick<
	HermesBridge,
	| 'list_sessions'
	| 'create_session'
	| 'resume_session'
	| 'open_session'
	| 'close_session'
	| 'get_session_status'
	| 'get_history'
	| 'list_commands'
	| 'dispatch_command'
	| 'get_delegation_status'
	| 'list_subagents'
	| 'interrupt_subagent'
	| 'steer_subagent'
	| 'interrupt_session'
	| 'answer_request'
	| 'respond_to_approval'
	| 'lock_clarification'
>;

export type HermesActionService = {
	connect(): Promise<void>;
	answer_interactive_request(request_id: string, result: Record<string, unknown>): boolean;
	bridge: BridgeActions;
	sessions: Pick<SessionCoordinator, 'submit_prompt' | 'recover_session'>;
};

async function execute_action(
	service: HermesActionService,
	action: z.infer<typeof action_schema>
): Promise<unknown> {
	switch (action.action) {
		case 'list_sessions':
			return service.bridge.list_sessions();
		case 'create_session':
			return service.bridge.create_session({ cwd: action.cwd });
		case 'resume_session':
			return service.bridge.resume_session(action.session_id);
		case 'open_session':
			return service.bridge.open_session(action.session_id);
		case 'close_session':
			return service.bridge.close_session(action.session_id);
		case 'session_status':
			return service.bridge.get_session_status(action.session_id);
		case 'history':
			return service.bridge.get_history(action.session_id);
		case 'recover':
			return service.sessions.recover_session(action.session_id, action.replay_epoch);
		case 'submit_prompt':
			return service.sessions.submit_prompt(action.session_id, action.prompt);
		case 'list_commands':
			return service.bridge.list_commands(action.session_id);
		case 'dispatch_command':
			return service.bridge.dispatch_command(action.session_id, action.command);
		case 'delegation_status':
			return service.bridge.get_delegation_status();
		case 'list_subagents':
			return service.bridge.list_subagents(action.session_id);
		case 'interrupt_subagent':
			return service.bridge.interrupt_subagent(action.session_id, action.subagent_id);
		case 'steer_subagent':
			return service.bridge.steer_subagent(
				action.session_id,
				action.subagent_id,
				action.instruction
			);
		case 'interrupt_session':
			return service.bridge.interrupt_session(action.session_id);
		case 'answer_request':
			if (service.answer_interactive_request(action.request_id, action.result)) {
				return { status: 'ok' };
			}
			return service.bridge.answer_request(action.request_id, action.result);
		case 'respond_approval':
			return service.bridge.respond_to_approval(
				action.session_id,
				action.request_id,
				action.choice
			);
		case 'lock_clarification':
			return service.bridge.lock_clarification(
				action.request_id,
				action.question_id,
				action.answer
			);
	}
}

export async function hermes_action_response(
	request: Request,
	service: HermesActionService
): Promise<Response> {
	let action: z.infer<typeof action_schema>;
	try {
		action = await read_validated_json(request, action_schema, 16 * 1024);
	} catch (error) {
		return boundary_error_response(error);
	}

	try {
		await service.connect();
		return Response.json({ result: await execute_action(service, action) });
	} catch (error) {
		if (error instanceof Error && /active|uncertain/i.test(error.message)) {
			return Response.json(
				{ error: { code: 'SESSION_CONFLICT', message: 'Session state must be reconciled first' } },
				{ status: 409 }
			);
		}
		return Response.json(
			{ error: { code: 'HERMES_UNAVAILABLE', message: 'Hermes action could not be completed' } },
			{ status: 503 }
		);
	}
}
