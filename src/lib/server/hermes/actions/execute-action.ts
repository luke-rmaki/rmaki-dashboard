import type { HermesAction } from './schema';
import type { HermesActionService } from './types';

export async function execute_action(
	service: HermesActionService,
	action: HermesAction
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
