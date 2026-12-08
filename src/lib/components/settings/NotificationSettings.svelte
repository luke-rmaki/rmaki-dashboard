<script lang="ts">
	import { onMount } from 'svelte';
	import {
		create_browser_notification_client,
		type NotificationClient,
		type NotificationDeviceStatus,
		type NotificationPreferences
	} from '../../client/notifications';

	type Client = Pick<NotificationClient, 'load' | 'enable' | 'update_preferences' | 'disable'>;
	type Props = { client?: Client };
	let { client }: Props = $props();
	let notification_client = $derived(client ?? create_browser_notification_client());
	let status = $state<NotificationDeviceStatus>({ state: 'idle' });
	let busy = $state(false);
	let preferences = $state<NotificationPreferences>({
		hermes: true,
		calendar: true,
		twos: true,
		sync_failures: true
	});

	const categories: Array<{ key: keyof NotificationPreferences; label: string }> = [
		{ key: 'hermes', label: 'Hermes completion or action required' },
		{ key: 'calendar', label: 'Upcoming Calendar events' },
		{ key: 'twos', label: 'Due Twos tasks' },
		{ key: 'sync_failures', label: 'Persistent synchronization failures' }
	];

	onMount(async () => {
		if (!notification_client) {
			status = { state: 'unavailable' };
			return;
		}
		status = await notification_client.load();
		if (status.preferences) preferences = status.preferences;
	});

	async function enable() {
		if (!notification_client) return;
		busy = true;
		status = await notification_client.enable(preferences);
		if (status.preferences) preferences = status.preferences;
		busy = false;
	}

	async function set_preference(key: keyof NotificationPreferences, enabled: boolean) {
		if (!notification_client) return;
		preferences = { ...preferences, [key]: enabled };
		busy = true;
		status = await notification_client.update_preferences(preferences);
		if (status.preferences) preferences = status.preferences;
		busy = false;
	}

	async function disable() {
		if (!notification_client) return;
		busy = true;
		status = await notification_client.disable();
		busy = false;
	}
</script>

<div class="notification-settings" aria-live="polite">
	{#if status.state === 'active'}
		<div class="status-line">
			<strong>Notifications enabled</strong><span>This device is active.</span>
		</div>
		<fieldset disabled={busy}>
			<legend>Notify this device about</legend>
			{#each categories as category (category.key)}
				<label>
					<input
						type="checkbox"
						checked={preferences[category.key]}
						onchange={(event) => set_preference(category.key, event.currentTarget.checked)}
					/>
					<span>{category.label}</span>
				</label>
			{/each}
		</fieldset>
		{#if status.last_error_code}
			<p class="problem">Delivery needs attention: {status.last_error_code.replaceAll('_', ' ')}</p>
		{:else if status.last_success_at}
			<p>Last delivered {new Date(status.last_success_at).toLocaleString()}.</p>
		{:else}
			<p>No notification has been delivered to this device yet.</p>
		{/if}
		<button type="button" disabled={busy} onclick={disable}>Disable on this device</button>
	{:else if status.state === 'denied'}
		<div class="status-line">
			<strong>Notifications blocked</strong><span
				>Allow notifications in system settings, then try again.</span
			>
		</div>
	{:else if status.state === 'disabled'}
		<div class="status-line">
			<strong>Subscription disabled</strong><span
				>The push service rejected this device subscription.</span
			>
		</div>
		<button type="button" disabled={busy} onclick={enable}>Set up again</button>
	{:else if status.state === 'unavailable'}
		<div class="status-line">
			<strong>Notifications unavailable</strong><span
				>This browser may not support installed PWA notifications, or status could not be loaded.</span
			>
		</div>
	{:else}
		<div class="status-line">
			<strong>Notifications are off</strong><span
				>Permission is requested only after you choose Enable.</span
			>
		</div>
		<button class="primary" type="button" disabled={busy} onclick={enable}
			>Enable notifications</button
		>
	{/if}
</div>

<style>
	.notification-settings {
		background: var(--color-surface);
		border: var(--size-border) solid var(--color-border);
		border-radius: var(--radius-md);
		padding: var(--space-4);
	}

	.status-line {
		display: grid;
		gap: var(--space-1);
		margin-bottom: var(--space-4);
	}

	.status-line span,
	p {
		color: var(--color-text-muted);
	}

	fieldset {
		border: 0;
		padding: 0;
		margin: 0 0 var(--space-4);
		display: grid;
		gap: var(--space-2);
	}

	legend {
		font-weight: var(--font-weight-medium);
		margin-bottom: var(--space-2);
	}

	label {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		min-height: var(--size-control-min);
	}

	input {
		width: var(--size-icon);
		height: var(--size-icon);
	}

	button {
		min-height: var(--size-control-min);
		border: var(--size-border) solid var(--color-border);
		border-radius: var(--radius-sm);
		background: var(--color-surface);
		color: var(--color-text);
		padding: var(--space-2) var(--space-4);
		font-weight: var(--font-weight-medium);
	}

	button.primary {
		border-color: var(--color-accent);
		background: var(--color-accent);
		color: var(--color-surface);
	}

	.problem {
		color: var(--color-danger);
	}
</style>
