<script lang="ts">
	import { onMount } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import TwosView from '#lib/components/twos/TwosView.svelte';
	import type { TwosMutationPresentation, TwosViewTask } from '../../lib/components/twos/types';
	import {
		open_twos_queue,
		type NewQueuedTwosMutation,
		type QueuedTwosMutation,
		type TwosMutationQueue
	} from '../../lib/client/twos/queue';
	import { TwosRetryCoordinator } from '../../lib/client/twos/retry-coordinator';
	import {
		open_integration_cache,
		type IntegrationCache
	} from '../../lib/client/integration-cache';

	type TwosPayload = {
		tasks: TwosViewTask[];
		freshness: { status: 'current' | 'stale'; fetched_at: string };
	};

	let tasks = $state<TwosViewTask[]>([]);
	let status = $state<'loading' | 'ready' | 'unavailable'>('loading');
	let freshness_status = $state<'current' | 'stale'>('current');
	let fetched_at = $state<string | undefined>();
	let mutation_states = $state<Record<string, TwosMutationPresentation>>({});
	let queue: TwosMutationQueue | undefined;
	let retry_coordinator: TwosRetryCoordinator | undefined;
	let integration_cache: IntegrationCache | undefined;
	let latest_mutations = new SvelteMap<string, QueuedTwosMutation>();

	async function load_tasks(): Promise<void> {
		status = 'loading';
		const snapshot_key = 'twos:limit=100&completed=false';
		try {
			const response = await fetch('/api/twos?limit=100&completed=false');
			if (!response.ok) throw new Error('Twos request failed');
			const payload = (await response.json()) as TwosPayload;
			tasks = payload.tasks;
			freshness_status = payload.freshness.status;
			fetched_at = payload.freshness.fetched_at;
			status = 'ready';
			await integration_cache?.put({
				key: snapshot_key,
				payload,
				fetched_at: payload.freshness.fetched_at
			});
			await refresh_queue_presentations();
		} catch {
			const cached = await integration_cache?.get<TwosPayload>(snapshot_key);
			if (!cached) {
				status = 'unavailable';
				return;
			}
			tasks = cached.payload.tasks;
			freshness_status = 'stale';
			fetched_at = cached.fetched_at;
			status = 'ready';
			await refresh_queue_presentations();
		}
	}

	async function refresh_queue_presentations(): Promise<void> {
		if (!queue) return;
		latest_mutations = new SvelteMap();
		for (const mutation of await queue.list()) {
			if (mutation.thing_id) latest_mutations.set(mutation.thing_id, mutation);
		}
		const next_states: Record<string, TwosMutationPresentation> = {};
		for (const [task_id, mutation] of latest_mutations) {
			if (mutation.state === 'confirmed') {
				next_states[task_id] = { status: 'confirmed' };
				if (typeof mutation.payload.completed === 'boolean') {
					tasks = tasks.map((task) =>
						task.id === task_id
							? { ...task, completed: mutation.payload.completed as boolean }
							: task
					);
				}
			} else if (mutation.state === 'conflict') {
				next_states[task_id] = { status: 'conflict', message: 'Task changed in Twos' };
			} else if (mutation.state === 'failed') {
				next_states[task_id] = { status: 'failed', message: 'Twos rejected this change' };
			} else if (mutation.state === 'unresolved') {
				next_states[task_id] = {
					status: 'failed',
					message: 'Confirmation unknown. Review before retrying.'
				};
			} else if (mutation.last_error) {
				next_states[task_id] = {
					status: 'failed',
					message: 'Offline before synchronization'
				};
			} else {
				next_states[task_id] = { status: 'pending' };
			}
		}
		mutation_states = next_states;
	}

	function toggle_task(task: TwosViewTask, completed: boolean): void {
		const mutation: NewQueuedTwosMutation = {
			id: crypto.randomUUID(),
			operation: 'update_task',
			thing_id: task.id,
			list_id: task.list_id,
			expected_updated: task.updated,
			payload: { completed },
			created_at: new Date().toISOString()
		};
		if (retry_coordinator) void retry_coordinator.enqueue(mutation);
	}

	async function send_mutation(mutation: QueuedTwosMutation) {
		const response = await fetch('/api/twos', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				id: mutation.id,
				operation: mutation.operation,
				...(mutation.thing_id ? { thing_id: mutation.thing_id } : {}),
				...(mutation.list_id ? { list_id: mutation.list_id } : {}),
				...(mutation.expected_updated ? { expected_updated: mutation.expected_updated } : {}),
				payload: mutation.payload
			})
		});
		if (response.status >= 500) throw new Error('Twos is unavailable');
		const result = (await response.json()) as {
			outcome?: 'confirmed' | 'conflict' | 'failed' | 'unresolved';
		};
		if (!result.outcome) throw new Error('Twos returned an invalid mutation response');
		return { outcome: result.outcome };
	}

	async function retry(task_id: string): Promise<void> {
		if (!queue || !retry_coordinator) return;
		const mutation = latest_mutations.get(task_id);
		if (!mutation) return;
		if (mutation.state === 'pending') {
			await retry_coordinator.retry();
			return;
		}
		const task = tasks.find(({ id }) => id === task_id);
		await retry_coordinator.enqueue({
			...mutation,
			id: crypto.randomUUID(),
			expected_updated: task?.updated ?? mutation.expected_updated,
			created_at: new Date().toISOString()
		});
	}

	onMount(() => {
		let disposed = false;
		void (async () => {
			[queue, integration_cache] = await Promise.all([open_twos_queue(), open_integration_cache()]);
			if (disposed) {
				queue.close();
				integration_cache.close();
				return;
			}
			retry_coordinator = new TwosRetryCoordinator({
				queue,
				send: send_mutation,
				on_change: refresh_queue_presentations
			});
			await refresh_queue_presentations();
			await retry_coordinator.start();
			await load_tasks();
		})();
		return () => {
			disposed = true;
			retry_coordinator?.stop();
			queue?.close();
			integration_cache?.close();
		};
	});
</script>

<svelte:head>
	<title>Twos | Home dashboard</title>
	<meta name="description" content="Household tasks synchronized with Twos." />
</svelte:head>

<TwosView
	{tasks}
	{status}
	{freshness_status}
	{fetched_at}
	{mutation_states}
	on_toggle={toggle_task}
	on_retry={retry}
	on_reload={load_tasks}
/>
