<script lang="ts">
	import NotificationSettings from '#lib/components/settings/NotificationSettings.svelte';
	import AppShell from '#lib/components/shell/AppShell.svelte';
</script>

<svelte:head><title>Settings | Home dashboard</title></svelte:head>

<AppShell active_route="settings">
	<div class="settings-page">
		<header>
			<h1>Settings</h1>
			<p>Review integration access and device features.</p>
		</header>

		<section aria-labelledby="integrations-heading">
			<h2 id="integrations-heading">Integrations</h2>
			<ul>
				<li>
					<div><strong>Hermes</strong><span>Gateway connection appears in Chat.</span></div>
					<span class="state">View status in Chat</span>
				</li>
				<li>
					<div>
						<strong>Google Calendar</strong><span>Read-only household schedule access.</span>
					</div>
					<span class="state">Read only</span>
				</li>
				<li>
					<div>
						<strong>Twos</strong><span>Task updates retry when this device reconnects.</span>
					</div>
					<span class="state">Sync enabled</span>
				</li>
			</ul>
		</section>

		<section aria-labelledby="notifications-heading">
			<h2 id="notifications-heading">Notifications</h2>
			<NotificationSettings />
		</section>
	</div>
</AppShell>

<style>
	.settings-page {
		padding: var(--space-5);
	}

	header,
	section {
		max-width: var(--size-reading-width);
	}

	header {
		margin-bottom: var(--space-6);
	}

	h1,
	h2,
	p {
		margin-top: 0;
	}

	h1 {
		margin-bottom: var(--space-1);
		font-size: var(--font-size-xl);
		line-height: var(--line-height-tight);
	}

	h2 {
		font-size: var(--font-size-lg);
	}

	header p,
	li span {
		color: var(--color-text-muted);
	}

	section + section {
		margin-top: var(--space-6);
	}

	ul {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		gap: var(--space-3);
	}

	li {
		background: var(--color-surface);
		border: var(--size-border) solid var(--color-border);
		border-radius: var(--radius-md);
		padding: var(--space-4);
	}

	li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-4);
	}

	li div {
		display: grid;
		gap: var(--space-1);
	}

	.state {
		flex: 0 0 auto;
		font-size: var(--font-size-sm);
	}

	@media (max-width: 700px) {
		.settings-page {
			padding: var(--space-4);
		}

		li {
			align-items: flex-start;
			flex-direction: column;
		}
	}
</style>
