<script lang="ts">
	import { onMount } from 'svelte';
	import ChatDashboard from '#lib/components/chat/ChatDashboard.svelte';
	import type {
		ChatConnectionState,
		ChatRunState,
		ChatTimelineItem,
		HermesSessionSummary
	} from '../lib/components/chat/types';

	type JsonRecord = Record<string, unknown>;

	let sessions = $state<HermesSessionSummary[]>([]);
	let selected_session_id = $state<string>();
	let connection_state = $state<ChatConnectionState>('connecting');
	let run_state = $state<ChatRunState>('idle');
	let timeline = $state<ChatTimelineItem[]>([]);
	let commands = $state<string[]>([]);

	function as_record(value: unknown): JsonRecord {
		return value && typeof value === 'object' && !Array.isArray(value) ? (value as JsonRecord) : {};
	}

	function text_value(value: unknown, fallback = ''): string {
		return typeof value === 'string' ? value : fallback;
	}

	async function hermes_action(action: JsonRecord): Promise<unknown> {
		const response = await fetch('/api/hermes/actions', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(action)
		});
		const body = as_record(await response.json());
		if (!response.ok) {
			const error = as_record(body.error);
			throw new Error(text_value(error.message, 'Hermes action failed'));
		}
		return body.result;
	}

	function normalize_sessions(value: unknown): HermesSessionSummary[] {
		const result = as_record(value);
		const raw_sessions = Array.isArray(value)
			? value
			: Array.isArray(result.sessions)
				? result.sessions
				: [];
		return raw_sessions.flatMap((entry) => {
			const session = as_record(entry);
			const id = text_value(session.id, text_value(session.session_id));
			if (!id) return [];
			const raw_status = text_value(session.status, 'idle');
			const status: HermesSessionSummary['status'] =
				raw_status === 'streaming' || raw_status === 'running'
					? 'streaming'
					: raw_status === 'waiting'
						? 'waiting'
						: raw_status === 'failed'
							? 'failed'
							: 'idle';
			return [
				{
					id,
					title: text_value(session.title, 'Untitled session'),
					status,
					detail: status === 'streaming' ? 'Streaming now' : text_value(session.detail, 'Ready')
				}
			];
		});
	}

	function normalize_history(value: unknown): ChatTimelineItem[] {
		const result = as_record(value);
		const raw_messages = Array.isArray(result.messages)
			? result.messages
			: Array.isArray(result.history)
				? result.history
				: [];
		return raw_messages.flatMap((entry, index) => {
			const message = as_record(entry);
			const role = text_value(message.role);
			const text = text_value(message.text, text_value(message.content));
			if (!text || (role !== 'user' && role !== 'assistant')) return [];
			return [
				{
					id: text_value(message.id, `history-${index}`),
					kind: role,
					text
				} as ChatTimelineItem
			];
		});
	}

	function replace_or_append(item: ChatTimelineItem): void {
		const existing_index = timeline.findIndex((existing_item) => existing_item.id === item.id);
		if (existing_index === -1) timeline = [...timeline, item];
		else
			timeline = timeline.map((existing_item, index) =>
				index === existing_index ? item : existing_item
			);
	}

	function applies_to_selected_session(payload: JsonRecord): boolean {
		const event_session_id = text_value(payload.session_id);
		return !event_session_id || event_session_id === selected_session_id;
	}

	function request_options(payload: JsonRecord, request_type: 'approval' | 'clarification') {
		if (Array.isArray(payload.options)) {
			return payload.options.flatMap((entry, index) => {
				if (typeof entry === 'string')
					return [{ value: entry, label: entry, primary: index === 0 }];
				const option = as_record(entry);
				const value = text_value(option.value);
				if (!value) return [];
				return [
					{
						value,
						label: text_value(option.label, value),
						primary: option.primary === true || index === 0
					}
				];
			});
		}
		return request_type === 'approval'
			? [
					{ value: 'once', label: 'Allow once', primary: true },
					{ value: 'always', label: 'Always allow' },
					{ value: 'deny', label: 'Deny' }
				]
			: [{ value: 'continue', label: 'Continue', primary: true }];
	}

	function handle_gateway_event(type: string, payload: JsonRecord): void {
		if (type === 'gateway.connection') {
			const state = text_value(payload.state);
			if (state === 'connected' || state === 'connecting' || state === 'disconnected') {
				connection_state = state;
			}
			return;
		}
		if (type === 'gateway.recovery_unresolved' || type === 'gateway.recovery_failed') {
			run_state = 'uncertain';
			timeline = [
				...timeline,
				{
					id: crypto.randomUUID(),
					kind: 'status',
					text: text_value(
						payload.message,
						'Hermes recovery needs attention before another message.'
					),
					tone: 'warning'
				}
			];
			return;
		}
		if (!applies_to_selected_session(payload)) return;

		if (type === 'message.delta') {
			const id = text_value(payload.message_id, text_value(payload.turn_id, 'active-assistant'));
			const existing = timeline.find((item) => item.id === id && item.kind === 'assistant');
			const text = text_value(payload.text, text_value(payload.delta));
			replace_or_append({
				id,
				kind: 'assistant',
				text: existing && existing.kind === 'assistant' ? `${existing.text}${text}` : text,
				streaming: true
			});
			run_state = 'active';
			return;
		}
		if (type === 'message.complete') {
			const id = text_value(payload.message_id, text_value(payload.turn_id, 'active-assistant'));
			const existing = timeline.find((item) => item.id === id && item.kind === 'assistant');
			replace_or_append({
				id,
				kind: 'assistant',
				text: text_value(
					payload.text,
					existing && existing.kind === 'assistant' ? existing.text : 'Hermes completed the turn.'
				),
				streaming: false
			});
			run_state = 'idle';
			return;
		}
		if (type.startsWith('tool.')) {
			const status =
				type === 'tool.complete' ? 'complete' : type === 'tool.start' ? 'starting' : 'generating';
			replace_or_append({
				id: text_value(payload.tool_call_id, text_value(payload.id, crypto.randomUUID())),
				kind: 'tool',
				name: text_value(payload.name, 'Hermes tool'),
				status,
				output: text_value(payload.output)
			});
			return;
		}
		if (type === 'request.opened') {
			const request_type =
				text_value(payload.request_type, text_value(payload.kind)) === 'clarification'
					? 'clarification'
					: 'approval';
			const id = text_value(payload.request_id, text_value(payload.id, crypto.randomUUID()));
			replace_or_append({
				id,
				kind: 'request',
				request_type,
				question_id: text_value(payload.question_id) || undefined,
				title: request_type === 'approval' ? 'Approval required' : 'Hermes needs a detail',
				detail: text_value(
					payload.prompt,
					text_value(payload.detail, 'Hermes is waiting for your response.')
				),
				options: request_options(payload, request_type)
			});
			run_state = 'waiting_request';
			return;
		}
		if (type === 'request.cancel') {
			const request_id = text_value(payload.request_id, text_value(payload.id));
			timeline = timeline.filter((item) => item.id !== request_id);
			run_state = 'active';
			return;
		}
		if (type.startsWith('subagent.')) {
			const status = type.endsWith('complete')
				? 'complete'
				: type.endsWith('failed')
					? 'failed'
					: 'running';
			replace_or_append({
				id: text_value(payload.subagent_id, text_value(payload.id, crypto.randomUUID())),
				kind: 'subagent',
				name: text_value(payload.name, 'Delegated task'),
				status,
				detail: text_value(payload.detail, text_value(payload.status, 'Delegated work updated'))
			});
		}
	}

	async function load_sessions(): Promise<void> {
		try {
			const result = await hermes_action({ action: 'list_sessions' });
			sessions = normalize_sessions(result);
			selected_session_id ??= sessions[0]?.id;
			connection_state = 'connected';
			const command_result = as_record(
				await hermes_action({
					action: 'list_commands',
					...(selected_session_id ? { session_id: selected_session_id } : {})
				})
			);
			const raw_commands = Array.isArray(command_result.commands) ? command_result.commands : [];
			commands = raw_commands.flatMap((entry) => {
				if (typeof entry === 'string') return [entry];
				const command = text_value(as_record(entry).command, text_value(as_record(entry).name));
				return command ? [command] : [];
			});
		} catch {
			connection_state = 'disconnected';
		}
	}

	async function select_session(session_id: string): Promise<void> {
		selected_session_id = session_id;
		timeline = [];
		try {
			await hermes_action({ action: 'open_session', session_id });
			timeline = normalize_history(await hermes_action({ action: 'history', session_id }));
		} catch {
			timeline = [
				{
					id: crypto.randomUUID(),
					kind: 'status',
					text: 'This session could not be opened. Check the Hermes connection and try again.',
					tone: 'negative'
				}
			];
		}
	}

	async function create_session(): Promise<void> {
		try {
			const created = as_record(await hermes_action({ action: 'create_session' }));
			const session_id = text_value(created.session_id, text_value(created.id));
			await load_sessions();
			if (session_id) await select_session(session_id);
		} catch {
			connection_state = 'disconnected';
		}
	}

	async function submit_prompt(prompt: string): Promise<void> {
		if (!selected_session_id) return;
		timeline = [...timeline, { id: crypto.randomUUID(), kind: 'user', text: prompt }];
		run_state = 'active';
		try {
			await hermes_action({ action: 'submit_prompt', session_id: selected_session_id, prompt });
		} catch {
			run_state = 'uncertain';
			timeline = [
				...timeline,
				{
					id: crypto.randomUUID(),
					kind: 'status',
					text: 'Hermes may have received that message. Reconnect and reconcile before sending it again.',
					tone: 'warning'
				}
			];
		}
	}

	async function answer_request(
		request_id: string,
		request_type: 'approval' | 'clarification',
		answer: string,
		question_id?: string
	): Promise<void> {
		try {
			await hermes_action({
				action: 'answer_request',
				request_id,
				result:
					request_type === 'approval'
						? { choice: answer }
						: { answer, ...(question_id ? { question_id } : {}) }
			});
			timeline = timeline.filter((item) => item.id !== request_id);
			run_state = 'active';
		} catch {
			timeline = [
				...timeline,
				{
					id: crypto.randomUUID(),
					kind: 'status',
					text: 'That request is no longer open. Refresh the session before continuing.',
					tone: 'warning'
				}
			];
		}
	}

	onMount(() => {
		void load_sessions();
		const event_source = new EventSource('/api/hermes/events');
		event_source.onopen = () => (connection_state = 'connected');
		event_source.onerror = () => (connection_state = 'disconnected');
		const event_types = [
			'gateway.connection',
			'gateway.recovery_unresolved',
			'gateway.recovery_failed',
			'message.delta',
			'message.complete',
			'tool.start',
			'tool.generating',
			'tool.complete',
			'request.opened',
			'request.cancel',
			'subagent.started',
			'subagent.status',
			'subagent.complete',
			'subagent.failed'
		];
		for (const type of event_types) {
			event_source.addEventListener(type, (event) => {
				try {
					handle_gateway_event(type, as_record(JSON.parse((event as MessageEvent).data)));
				} catch {
					connection_state = 'disconnected';
				}
			});
		}
		return () => event_source.close();
	});
</script>

<svelte:head>
	<title>Hermes chat | Home dashboard</title>
	<meta name="description" content="Chat with Hermes and manage active agent sessions." />
</svelte:head>

<ChatDashboard
	{sessions}
	{selected_session_id}
	{connection_state}
	{run_state}
	{timeline}
	{commands}
	on_select_session={(session_id) => void select_session(session_id)}
	on_create_session={() => void create_session()}
	on_submit_prompt={(prompt) => void submit_prompt(prompt)}
	on_interrupt={() =>
		selected_session_id &&
		void hermes_action({ action: 'interrupt_session', session_id: selected_session_id })}
	on_command={(command) =>
		selected_session_id &&
		void hermes_action({ action: 'dispatch_command', session_id: selected_session_id, command })}
	on_request_answer={(request_id, request_type, answer, question_id) =>
		void answer_request(request_id, request_type, answer, question_id)}
	on_subagent_interrupt={(subagent_id) =>
		selected_session_id &&
		void hermes_action({
			action: 'interrupt_subagent',
			session_id: selected_session_id,
			subagent_id
		})}
	on_subagent_steer={(subagent_id) =>
		selected_session_id &&
		void hermes_action({
			action: 'steer_subagent',
			session_id: selected_session_id,
			subagent_id,
			instruction: 'Continue with the current task and report blockers.'
		})}
/>
