<script lang="ts">
	import AppShell from '../shell/AppShell.svelte';
	import type { CalendarViewEvent } from './types';

	type Props = {
		events: CalendarViewEvent[];
		status: 'loading' | 'ready' | 'unavailable';
		freshness_status: 'current' | 'stale';
		fetched_at?: string;
		range_label: string;
		on_navigate?: (direction: 'previous' | 'today' | 'next') => void;
		on_retry?: () => void;
	};

	let {
		events,
		status,
		freshness_status,
		fetched_at,
		range_label,
		on_navigate = () => undefined,
		on_retry = () => undefined
	}: Props = $props();

	function event_day(event: CalendarViewEvent): string {
		const date = event.all_day ? new Date(`${event.start}T00:00:00`) : new Date(event.start);
		return new Intl.DateTimeFormat(undefined, {
			weekday: 'short',
			month: 'short',
			day: 'numeric'
		}).format(date);
	}

	function event_time(event: CalendarViewEvent): string {
		if (event.all_day) return 'All day';
		return new Intl.DateTimeFormat(undefined, {
			hour: 'numeric',
			minute: '2-digit'
		}).format(new Date(event.start));
	}

	function fetched_label(value: string | undefined): string {
		if (!value) return 'an earlier refresh';
		return new Intl.DateTimeFormat(undefined, {
			month: 'short',
			day: 'numeric',
			hour: 'numeric',
			minute: '2-digit'
		}).format(new Date(value));
	}
</script>

<AppShell active_route="calendar">
	<div class="page">
		<header class="page-header">
			<div>
				<h1>Calendar</h1>
				<p>{range_label}</p>
			</div>
			<div class="range-actions" aria-label="Calendar range">
				<button type="button" onclick={() => on_navigate('previous')}>Previous week</button>
				<button type="button" onclick={() => on_navigate('today')}>Today</button>
				<button type="button" onclick={() => on_navigate('next')}>Next week</button>
			</div>
		</header>

		{#if freshness_status === 'stale'}
			<section class="stale-banner" aria-label="Stale calendar data">
				<strong>Showing cached calendar data</strong>
				<span>Last refreshed {fetched_label(fetched_at)}. New changes may be missing.</span>
			</section>
		{/if}

		<section class="calendar-content" aria-live="polite" aria-busy={status === 'loading'}>
			{#if status === 'loading'}
				<div class="state-card">
					<h2>Loading calendar</h2>
					<p>Fetching events for this range.</p>
				</div>
			{:else if status === 'unavailable'}
				<div class="state-card error-state">
					<h2>Calendar is unavailable</h2>
					<p>Check the Google Calendar connection, then try again.</p>
					<button class="primary" type="button" onclick={on_retry}>Try again</button>
				</div>
			{:else if events.length === 0}
				<div class="state-card">
					<h2>No events in this range</h2>
					<p>Choose another week to look further ahead or back.</p>
				</div>
			{:else}
				<ol class="event-list">
					{#each events as event (event.calendar_id + event.id)}
						<li class="event-card">
							<div class="event-when">
								<strong>{event_day(event)}</strong>
								<span>{event_time(event)}</span>
							</div>
							<div class="event-detail">
								<h2>{event.title}</h2>
								{#if event.location}<p>{event.location}</p>{/if}
							</div>
						</li>
					{/each}
				</ol>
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
	.state-card p,
	.event-detail p {
		margin: var(--space-1) 0 0;
		color: var(--color-text-muted);
	}

	.range-actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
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

	.event-list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--space-3);
	}

	.event-card,
	.state-card {
		background: var(--color-surface);
		border: var(--size-border) solid var(--color-border);
		border-radius: var(--radius-md);
		padding: var(--space-4);
	}

	.event-card {
		display: flex;
		gap: var(--space-5);
		align-items: flex-start;
	}

	.event-when {
		flex: 0 0 var(--size-calendar-date);
		display: grid;
		gap: var(--space-1);
	}

	.event-when span {
		color: var(--color-text-muted);
		font-size: var(--font-size-sm);
	}

	.event-detail {
		min-width: 0;
	}

	.event-detail h2,
	.state-card h2 {
		margin: 0;
		font-size: var(--font-size-md);
		overflow-wrap: anywhere;
	}

	.state-card {
		text-align: center;
		padding: var(--space-6);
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

		.page-header {
			align-items: flex-start;
			flex-direction: column;
		}

		.range-actions {
			width: 100%;
		}

		.range-actions button {
			flex: 1;
		}

		.event-card {
			gap: var(--space-3);
		}

		.event-when {
			flex-basis: var(--size-control-min);
		}
	}
</style>
