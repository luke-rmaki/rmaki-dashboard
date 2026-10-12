import type { GatewayRequestClient } from './gateway';

function required_text(value: string, label: string): string {
	const normalized_value = value.trim();
	if (!normalized_value) throw new Error(`${label} is required`);
	return normalized_value;
}

export class HermesBridge {
	constructor(private readonly client: GatewayRequestClient) {}

	create_session(input: { cwd?: string } = {}) {
		return this.client.request('session.create', input);
	}

	list_sessions() {
		return this.client.request('session.list', {});
	}

	resume_session(session_id: string) {
		return this.client.request('session.resume', {
			session_id: required_text(session_id, 'Session id')
		});
	}

	open_session(session_id: string) {
		return this.client.request('session.activate', {
			session_id: required_text(session_id, 'Session id')
		});
	}

	close_session(session_id: string) {
		return this.client.request('session.close', {
			session_id: required_text(session_id, 'Session id')
		});
	}

	get_session_status(session_id: string) {
		return this.client.request('session.status', {
			session_id: required_text(session_id, 'Session id')
		});
	}

	get_history(session_id: string) {
		return this.client.request('session.history', {
			session_id: required_text(session_id, 'Session id')
		});
	}

	get_events_since(session_id: string, after_sequence: number) {
		if (!Number.isSafeInteger(after_sequence) || after_sequence < 0) {
			throw new Error('Replay sequence must be a non-negative integer');
		}
		return this.client.request('session.events.since', {
			session_id: required_text(session_id, 'Session id'),
			last_seen: after_sequence
		});
	}

	submit_prompt(session_id: string, prompt: string) {
		return this.client.request('prompt.submit', {
			session_id: required_text(session_id, 'Session id'),
			text: required_text(prompt, 'Prompt')
		});
	}

	list_commands(session_id?: string) {
		return this.client.request(
			'commands.catalog',
			session_id ? { session_id: required_text(session_id, 'Session id') } : {}
		);
	}

	dispatch_command(session_id: string, command: string) {
		const normalized_command = required_text(command, 'Command');
		const [raw_name, ...argument_parts] = normalized_command.split(/\s+/);
		return this.client.request('command.dispatch', {
			session_id: required_text(session_id, 'Session id'),
			name: raw_name.replace(/^\//, ''),
			arg: argument_parts.join(' ')
		});
	}

	get_delegation_status() {
		return this.client.request('delegation.status', {});
	}

	list_subagents(session_id: string) {
		return this.client.request('subagent.list', {
			session_id: required_text(session_id, 'Session id')
		});
	}

	interrupt_subagent(session_id: string, subagent_id: string) {
		return this.client.request('subagent.interrupt', {
			session_id: required_text(session_id, 'Session id'),
			subagent_id: required_text(subagent_id, 'Subagent id')
		});
	}

	steer_subagent(session_id: string, subagent_id: string, instruction: string) {
		return this.client.request('subagent.steer', {
			session_id: required_text(session_id, 'Session id'),
			subagent_id: required_text(subagent_id, 'Subagent id'),
			text: required_text(instruction, 'Instruction')
		});
	}

	interrupt_session(session_id: string) {
		return this.client.request('session.interrupt', {
			session_id: required_text(session_id, 'Session id')
		});
	}

	answer_request(request_id: string, result: Record<string, unknown>) {
		return this.client.request('request.answer', {
			id: required_text(request_id, 'Request id'),
			result
		});
	}

	respond_to_approval(session_id: string, request_id: string, choice: string) {
		return this.client.request('approval.respond', {
			session_id: required_text(session_id, 'Session id'),
			request_id: required_text(request_id, 'Request id'),
			choice: required_text(choice, 'Approval choice')
		});
	}

	lock_clarification(request_id: string, question_id: string, answer: unknown) {
		return this.client.request('clarify.lock', {
			request_id: required_text(request_id, 'Request id'),
			question_id: required_text(question_id, 'Question id'),
			answer
		});
	}
}
