<script lang="ts">
	import AppShell from '../shell/AppShell.svelte';
	import type { TwosMutationPresentation, TwosViewTask } from './types';

	type Props = {
		tasks: TwosViewTask[];
		status: 'loading' | 'ready' | 'unavailable';
		freshness_status: 'current' | 'stale';
		fetched_at?: string;
		mutation_states: Record<string, TwosMutationPresentation>;
		on_toggle?: (task: TwosViewTask, completed: boolean) => void;
		on_retry?: (task_id: string) => void;
		on_reload?: () => void;
	};

	let {
		tasks,
		status,
		freshness_status,
		fetched_at,
		mutation_states,
		on_toggle = () => undefined,
		on_retry = () => undefined,
		on_reload = () => undefined
	}: Props = $props();

	function freshness_label(value: string | undefined): string {
		if (!value) return 'an earlier refresh';
		return new Intl.DateTimeFormat(undefined, {
			month: 'short',
			day: 'numeric',
			hour: 'numeric',
			minute: '2-digit'
		}).format(new Date(value));
	}

	function state_label(state: TwosMutationPresentation): string {
		if (state.status === 'pending') return 'Pending';
		if (state.status === 'confirmed') return 'Synced';
		if (state.status === 'conflict') return state.message ?? 'Changed in Twos';
		return state.message ?? 'Not synchronized';
	}
</script>

<AppShell active_route="twos">
	<div class="page">
		<header class="page-header">
			<div>
				<h1>Twos</h1>
				<p>Household tasks</p>
			</div>
			<button type="button" onclick={on_reload}>Refresh</button>
		</header>

		{#if freshness_status === 'stale'}
			<section class="stale-banner" aria-label="Stale Twos data">
				<strong>Showing cached Twos data</strong>
				<span>Last refreshed {freshness_label(fetched_at)}. Recent changes may be missing.</span>
			</section>
		{/if}

		<section class="task-content" aria-live="polite" aria-busy={status === 'loading'}>
			{#if status === 'loading'}
				<div class="state-card">
					<h2>Loading tasks</h2>
					<p>Fetching current tasks from Twos.</p>
				</div>
			{:else if status === 'unavailable'}
				<div class="state-card error-state">
					<h2>Twos is unavailable</h2>
					<p>Queued or failed changes remain visible. Check the connection, then retry.</p>
					<button class="primary" type="button" onclick={on_reload}>Try again</button>
				</div>
			{:else if tasks.length === 0}
				<div class="state-card">
					<h2>No current tasks</h2>
					<p>Completed and canceled items are not shown.</p>
				</div>
			{:else}
				<ul class="task-list">
					{#each tasks as task (task.id)}
						{@const mutation = mutation_states[task.id]}
						<li class:completed={task.completed} class="task-card">
							<label>
								<input
									type="checkbox"
									aria-label={task.text}
									checked={task.completed}
									disabled={mutation?.status === 'pending'}
									onchange={(event) =>
										on_toggle(task, (event.currentTarget as HTMLInputElement).checked)}
								/>
								<span>{task.text}</span>
							</label>
							{#if mutation}
								<div
									class:problem={mutation.status === 'conflict' || mutation.status === 'failed'}
									class="mutation-state"
								>
									<span>{state_label(mutation)}</span>
									{#if mutation.status === 'conflict' || mutation.status === 'failed'}
										<button type="button" onclick={() => on_retry(task.id)}>Retry</button>
									{/if}
								</div>
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	</div>
</AppShell>

<style>
	:global(*) {
		box-sizing: border-box;
	}

	button {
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

	.page {
		padding: var(--space-5);
	}

	.page-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-4);
		margin-bottom: var(--space-5);
	}

	h1 {
		margin: 0;
		font-size: var(--font-size-xl);
		line-height: var(--line-height-tight);
	}

	.page-header p,
	.state-card p {
		margin: var(--space-1) 0 0;
		color: var(--color-text-muted);
	}

	.stale-banner {
		background: var(--color-warning-muted);
		border: var(--size-border) solid var(--color-warning);
		border-radius: var(--radius-sm);
		padding: var(--space-3) var(--space-4);
		margin-bottom: var(--space-4);
		display: grid;
		gap: var(--space-1);
	}

	.stale-banner span {
		font-size: var(--font-size-sm);
	}

	.task-list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--space-3);
	}

	.task-card,
	.state-card {
		background: var(--color-surface);
		border: var(--size-border) solid var(--color-border);
		border-radius: var(--radius-md);
		padding: var(--space-4);
	}

	.task-card {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-4);
	}

	.task-card label {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		min-width: 0;
		min-height: var(--size-control-min);
		font-weight: var(--font-weight-medium);
	}

	.task-card input {
		width: var(--size-icon);
		height: var(--size-icon);
		margin: 0;
		accent-color: var(--color-accent);
	}

	.task-card label span {
		overflow-wrap: anywhere;
	}

	.task-card.completed label span {
		color: var(--color-text-muted);
		text-decoration: line-through;
	}

	.mutation-state {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: var(--space-2);
		color: var(--color-positive);
		font-size: var(--font-size-sm);
		text-align: right;
	}

	.mutation-state.problem {
		color: var(--color-negative);
	}

	.state-card {
		text-align: center;
		padding: var(--space-6);
	}

	.state-card h2 {
		margin: 0;
		font-size: var(--font-size-md);
	}

	.state-card button {
		margin-top: var(--space-4);
	}

	.error-state {
		border-color: var(--color-negative);
		background: var(--color-negative-muted);
	}

	@media (max-width: 700px) {
		.page {
			padding: var(--space-4);
		}

		.task-card {
			align-items: flex-start;
			flex-direction: column;
		}

		.mutation-state {
			width: 100%;
			justify-content: space-between;
			text-align: left;
		}
	}
</style>
