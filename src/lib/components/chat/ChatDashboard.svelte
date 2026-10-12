<script lang="ts">
	import AppShell from '../shell/AppShell.svelte';
	import type {
		ChatConnectionState,
		ChatRunState,
		ChatTimelineItem,
		HermesSessionSummary
	} from './types';

	type Props = {
		sessions: HermesSessionSummary[];
		selected_session_id?: string;
		connection_state: ChatConnectionState;
		run_state: ChatRunState;
		timeline: ChatTimelineItem[];
		commands: string[];
		on_select_session?: (session_id: string) => void;
		on_create_session?: () => void;
		on_submit_prompt?: (prompt: string) => void;
		on_interrupt?: () => void;
		on_command?: (command: string) => void;
		on_request_answer?: (
			request_id: string,
			request_type: 'approval' | 'clarification',
			answer: string,
			question_id?: string
		) => void;
		on_subagent_interrupt?: (subagent_id: string) => void;
		on_subagent_steer?: (subagent_id: string) => void;
	};

	let {
		sessions,
		selected_session_id,
		connection_state,
		run_state,
		timeline,
		commands,
		on_select_session = () => undefined,
		on_create_session = () => undefined,
		on_submit_prompt = () => undefined,
		on_interrupt = () => undefined,
		on_command = () => undefined,
		on_request_answer = () => undefined,
		on_subagent_interrupt = () => undefined,
		on_subagent_steer = () => undefined
	}: Props = $props();

	let prompt = $state('');
	let selected_session = $derived(
		sessions.find((session) => session.id === selected_session_id) ?? sessions[0]
	);
	let composer_disabled = $derived(
		!selected_session || connection_state !== 'connected' || run_state !== 'idle'
	);
	let status_text = $derived.by(() => {
		if (connection_state === 'connecting') return 'Connecting to Hermes';
		if (connection_state === 'disconnected') return 'Hermes disconnected';
		if (run_state === 'waiting_request') return 'Hermes needs your response';
		if (run_state === 'uncertain') return 'Turn outcome needs reconciliation';
		if (run_state === 'active') return 'Hermes is working';
		return 'Ready';
	});

	function submit_prompt(event: SubmitEvent) {
		event.preventDefault();
		const normalized_prompt = prompt.trim();
		if (!normalized_prompt || composer_disabled) return;
		on_submit_prompt(normalized_prompt);
		prompt = '';
	}
</script>

{#snippet rail_content()}
	<section class="session-region" aria-labelledby="sessions-label">
		<h2 id="sessions-label">Sessions</h2>
		<div class="sessions">
			{#each sessions as session (session.id)}
				<button
					class="session"
					class:selected={session.id === selected_session?.id}
					aria-current={session.id === selected_session?.id ? 'true' : undefined}
					onclick={() => on_select_session(session.id)}
				>
					<span>{session.title}</span>
					<small>{session.detail}</small>
				</button>
			{/each}
		</div>
	</section>
	<button class="new-session" type="button" onclick={on_create_session}>New session</button>
{/snippet}

<AppShell active_route="chat" {status_text} {rail_content} main_mode="chat">
	<div class="main">
		<header class="topbar">
			<div>
				<h1>{selected_session?.title ?? 'Hermes chat'}</h1>
				<div class="status" aria-live="polite">{status_text}</div>
			</div>
			{#if run_state === 'active' || run_state === 'waiting_request'}
				<button type="button" onclick={on_interrupt}>Stop turn</button>
			{/if}
		</header>

		<section class="timeline" aria-label="Conversation" aria-live="polite">
			{#if !selected_session}
				<section class="empty-state">
					<h2>Start a Hermes session</h2>
					<p>Create one session to begin a conversation.</p>
					<button class="primary" type="button" onclick={on_create_session}>Create session</button>
				</section>
			{:else if timeline.length === 0}
				<section class="empty-state">
					<h2>What should Hermes work on?</h2>
					<p>Send a focused request. Tool use, approvals, and delegated work appear here.</p>
				</section>
			{/if}

			{#each timeline as item (item.id)}
				{#if item.kind === 'user'}
					<article class="message user-message">
						<div class="role">You</div>
						<p>{item.text}</p>
					</article>
				{:else if item.kind === 'assistant'}
					<article class="message assistant-message" aria-busy={item.streaming ?? false}>
						<div class="role">Hermes</div>
						<p>{item.text}</p>
						{#if item.streaming}<span class="streaming-label">Streaming response</span>{/if}
					</article>
				{:else if item.kind === 'tool'}
					<section class="tool" data-state={item.status}>
						<header><strong>{item.name}</strong><span>{item.status}</span></header>
						{#if item.output}<pre>{item.output}</pre>{/if}
					</section>
				{:else if item.kind === 'status'}
					<div class="timeline-status" data-tone={item.tone ?? 'neutral'}>{item.text}</div>
				{:else if item.kind === 'request'}
					<section class="request" aria-labelledby={`request-${item.id}`}>
						<h2 id={`request-${item.id}`}>{item.title}</h2>
						<p>{item.detail}</p>
						<div class="request-actions">
							{#each item.options as option (option.value)}
								<button
									class:primary={option.primary}
									type="button"
									onclick={() =>
										on_request_answer(item.id, item.request_type, option.value, item.question_id)}
									>{option.label}</button
								>
							{/each}
						</div>
					</section>
				{:else if item.kind === 'subagent'}
					<section class="subagent" data-state={item.status}>
						<div><strong>{item.name}</strong><span>{item.status}</span></div>
						<p>{item.detail}</p>
						{#if item.status === 'running'}
							<div class="subagent-actions">
								<button type="button" onclick={() => on_subagent_steer(item.id)}>Steer</button>
								<button type="button" onclick={() => on_subagent_interrupt(item.id)}
									>Stop subagent</button
								>
							</div>
						{/if}
					</section>
				{/if}
			{/each}
		</section>

		<div class="composer-region">
			{#if commands.length > 0}
				<div class="commands" aria-label="Hermes commands">
					{#each commands as command (command)}
						<button type="button" onclick={() => on_command(command)}>{command}</button>
					{/each}
				</div>
			{/if}
			<form class="composer" onsubmit={submit_prompt}>
				<label for="prompt">Message Hermes</label>
				<div class="compose-row">
					<textarea
						id="prompt"
						rows="2"
						bind:value={prompt}
						disabled={composer_disabled}
						placeholder={composer_disabled ? status_text : 'Describe the next task'}></textarea>
					<button class="primary" type="submit" disabled={composer_disabled || !prompt.trim()}
						>Send message</button
					>
				</div>
			</form>
		</div>
	</div>
</AppShell>

<style>
	:global(*) {
		box-sizing: border-box;
	}

	button,
	textarea {
		min-height: var(--size-control-min);
	}

	button {
		border: var(--size-border) solid var(--color-border);
		border-radius: var(--radius-sm);
		background: var(--color-surface);
		color: var(--color-text);
		padding: var(--space-2) var(--space-4);
		font-weight: var(--font-weight-medium);
		cursor: pointer;
	}

	button.primary {
		border-color: var(--color-accent);
		background: var(--color-accent);
		color: var(--color-surface);
	}

	button:disabled,
	textarea:disabled {
		background: var(--color-surface-muted);
		color: var(--color-text-muted);
		cursor: not-allowed;
	}

	.status {
		color: var(--color-text-muted);
		font-size: var(--font-size-sm);
	}

	.sessions {
		display: grid;
		gap: var(--space-2);
	}

	.session.selected {
		background: var(--color-accent-muted);
		color: var(--color-accent-strong);
	}

	.session-region h2 {
		margin: 0 0 var(--space-1);
		font-size: var(--font-size-xs);
		color: var(--color-text-muted);
	}

	.session {
		width: 100%;
		text-align: left;
		border-color: var(--color-surface);
		padding: var(--space-3);
	}

	.session span,
	.session small {
		display: block;
	}

	.session small {
		margin-top: var(--space-1);
		color: var(--color-text-muted);
		font-size: var(--font-size-xs);
	}

	.new-session {
		width: 100%;
	}

	.main {
		min-width: 0;
		height: 100vh;
		display: grid;
		grid-template-rows: var(--layout-stack-rows);
	}

	.topbar {
		background: var(--color-surface);
		border-bottom: var(--size-border) solid var(--color-border);
		padding: var(--space-3) var(--space-5);
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
	}

	h1 {
		margin: 0;
		font-size: var(--font-size-lg);
		line-height: var(--line-height-tight);
	}

	.timeline {
		overflow: auto;
		padding: var(--space-5);
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
	}

	.message,
	.tool,
	.request,
	.subagent,
	.timeline-status,
	.empty-state {
		width: 100%;
		max-width: var(--size-message-max);
	}

	.user-message {
		align-self: flex-end;
		background: var(--color-accent-muted);
		border-radius: var(--radius-md);
		padding: var(--space-4);
	}

	.assistant-message {
		align-self: flex-start;
	}

	.role,
	.streaming-label {
		font-size: var(--font-size-xs);
		color: var(--color-text-muted);
		font-weight: var(--font-weight-medium);
	}

	.message p,
	.request p,
	.subagent p,
	.empty-state p {
		margin: 0;
		overflow-wrap: anywhere;
	}

	.streaming-label {
		display: block;
		margin-top: var(--space-2);
	}

	.tool,
	.subagent {
		background: var(--color-surface-muted);
		border: var(--size-border) solid var(--color-border);
		border-radius: var(--radius-sm);
		padding: var(--space-3);
	}

	.tool header,
	.subagent > div:first-child {
		display: flex;
		justify-content: space-between;
		gap: var(--space-3);
		text-transform: capitalize;
	}

	.tool pre {
		margin: var(--space-2) 0 0;
		font-family: var(--font-family-mono);
		font-size: var(--font-size-sm);
		white-space: pre-wrap;
		overflow-wrap: anywhere;
		color: var(--color-text-muted);
	}

	.timeline-status {
		border-left: var(--size-focus-ring) solid var(--color-border);
		padding: var(--space-2) var(--space-3);
		color: var(--color-text-muted);
	}

	.timeline-status[data-tone='warning'] {
		border-left-color: var(--color-warning);
		background: var(--color-warning-muted);
		color: var(--color-text);
	}

	.timeline-status[data-tone='negative'] {
		border-left-color: var(--color-negative);
		background: var(--color-negative-muted);
		color: var(--color-text);
	}

	.request {
		background: var(--color-warning-muted);
		border: var(--size-border) solid var(--color-warning);
		border-radius: var(--radius-md);
		padding: var(--space-4);
	}

	.request h2,
	.empty-state h2 {
		margin: 0 0 var(--space-2);
		font-size: var(--font-size-md);
	}

	.request-actions,
	.subagent-actions,
	.commands {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}

	.request-actions,
	.subagent-actions {
		margin-top: var(--space-3);
	}

	.composer-region {
		background: var(--color-surface);
		border-top: var(--size-border) solid var(--color-border);
		box-shadow: var(--shadow-surface);
	}

	.commands {
		padding: var(--space-2) var(--space-5) 0;
	}

	.commands button {
		min-height: var(--size-control-min);
		font-family: var(--font-family-mono);
		font-size: var(--font-size-sm);
	}

	.composer {
		padding: var(--space-3) var(--space-5) var(--space-4);
	}

	.composer label {
		display: block;
		font-size: var(--font-size-sm);
		font-weight: var(--font-weight-medium);
		margin-bottom: var(--space-2);
	}

	.compose-row {
		display: grid;
		grid-template-columns: var(--layout-compose-columns);
		gap: var(--space-2);
		align-items: end;
	}

	textarea {
		width: 100%;
		min-height: var(--size-composer-min);
		resize: vertical;
		border: var(--size-border) solid var(--color-border);
		border-radius: var(--radius-sm);
		background: var(--color-surface);
		color: var(--color-text);
		padding: var(--space-3);
	}

	.empty-state {
		align-self: center;
		margin: auto;
		text-align: center;
		padding: var(--space-5);
	}

	.empty-state button {
		margin-top: var(--space-4);
	}

	@media (max-width: 700px) {
		.main {
			height: 100%;
			min-height: 0;
		}

		.topbar,
		.timeline,
		.composer {
			padding-left: var(--space-4);
			padding-right: var(--space-4);
		}

		.compose-row {
			grid-template-columns: var(--layout-single-column);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		* {
			transition-duration: var(--duration-none);
			animation-duration: var(--duration-none);
		}
	}
</style>
