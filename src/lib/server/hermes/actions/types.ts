import type { HermesBridge } from '../bridge';
import type { SessionCoordinator } from '../session-coordinator';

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
