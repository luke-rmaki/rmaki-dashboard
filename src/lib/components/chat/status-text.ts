import type { ChatConnectionState, ChatRunState } from './types';

export function status_text(
	connection_state: ChatConnectionState,
	run_state: ChatRunState
): string {
	if (connection_state === 'connecting') return 'Connecting to Hermes';
	if (connection_state === 'disconnected') return 'Hermes disconnected';
	if (run_state === 'waiting_request') return 'Hermes needs your response';
	if (run_state === 'uncertain') return 'Turn outcome needs reconciliation';
	if (run_state === 'active') return 'Hermes is working';
	return 'Ready';
}
