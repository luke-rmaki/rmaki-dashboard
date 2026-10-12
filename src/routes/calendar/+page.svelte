<script lang="ts">
	import { onMount } from 'svelte';
	import { SvelteDate } from 'svelte/reactivity';
	import CalendarView from '#lib/components/calendar/CalendarView.svelte';
	import type { CalendarViewEvent } from '../../lib/components/calendar/types';
	import {
		open_integration_cache,
		type IntegrationCache
	} from '../../lib/client/integration-cache';

	type CalendarPayload = {
		events: CalendarViewEvent[];
		freshness: {
			status: 'current' | 'stale';
			fetched_at: string;
		};
	};

	let range_start = $state(start_of_day(new SvelteDate()));
	let events = $state<CalendarViewEvent[]>([]);
	let status = $state<'loading' | 'ready' | 'unavailable'>('loading');
	let freshness_status = $state<'current' | 'stale'>('current');
	let fetched_at = $state<string | undefined>();
	let integration_cache: IntegrationCache | undefined;

	function start_of_day(value: Date): SvelteDate {
		const result = new SvelteDate(value);
		result.setHours(0, 0, 0, 0);
		return result;
	}

	function range_end(): SvelteDate {
		const result = new SvelteDate(range_start);
		result.setDate(result.getDate() + 7);
		return result;
	}

	function range_label(): string {
		const formatter = new Intl.DateTimeFormat(undefined, {
			month: 'short',
			day: 'numeric',
			year: 'numeric'
		});
		return `${formatter.format(range_start)} - ${formatter.format(new SvelteDate(range_end().getTime() - 1))}`;
	}

	async function load_events(): Promise<void> {
		status = 'loading';
		const query = new URLSearchParams({
			start: range_start.toISOString(),
			end: range_end().toISOString()
		});
		const snapshot_key = `calendar:${query}`;
		try {
			const response = await fetch(`/api/calendar?${query}`);
			if (!response.ok) throw new Error('Calendar request failed');
			const payload = (await response.json()) as CalendarPayload;
			events = payload.events;
			freshness_status = payload.freshness.status;
			fetched_at = payload.freshness.fetched_at;
			status = 'ready';
			await integration_cache?.put({
				key: snapshot_key,
				payload,
				fetched_at: payload.freshness.fetched_at
			});
		} catch {
			const cached = await integration_cache?.get<CalendarPayload>(snapshot_key);
			if (!cached) {
				status = 'unavailable';
				return;
			}
			events = cached.payload.events;
			freshness_status = 'stale';
			fetched_at = cached.fetched_at;
			status = 'ready';
		}
	}

	function navigate(direction: 'previous' | 'today' | 'next'): void {
		if (direction === 'today') {
			range_start = start_of_day(new SvelteDate());
		} else {
			const next_start = new SvelteDate(range_start);
			next_start.setDate(next_start.getDate() + (direction === 'next' ? 7 : -7));
			range_start = next_start;
		}
		void load_events();
	}

	onMount(() => {
		let disposed = false;
		void (async () => {
			integration_cache = await open_integration_cache();
			if (disposed) {
				integration_cache.close();
				return;
			}
			await load_events();
		})();
		return () => {
			disposed = true;
			integration_cache?.close();
		};
	});
</script>

<svelte:head>
	<title>Calendar | Home dashboard</title>
	<meta name="description" content="Read-only household Google Calendar events." />
</svelte:head>

<CalendarView
	{events}
	{status}
	{freshness_status}
	{fetched_at}
	range_label={range_label()}
	on_navigate={navigate}
	on_retry={load_events}
/>
