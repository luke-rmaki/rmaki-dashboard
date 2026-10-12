<script lang="ts">
	import type { Snippet } from 'svelte';

	type RouteName = 'chat' | 'calendar' | 'twos' | 'settings';
	type Props = {
		active_route: RouteName;
		status_text?: string;
		rail_content?: Snippet;
		children?: Snippet;
		main_mode?: 'default' | 'chat';
	};

	let {
		active_route,
		status_text,
		rail_content,
		children,
		main_mode = 'default'
	}: Props = $props();

	const links: Array<{ route: RouteName; href: string; label: string }> = [
		{ route: 'chat', href: '/', label: 'Chat' },
		{ route: 'calendar', href: '/calendar', label: 'Calendar' },
		{ route: 'twos', href: '/twos', label: 'Twos' },
		{ route: 'settings', href: '/settings', label: 'Settings' }
	];
</script>

<div class="app-shell">
	<aside class="app-rail" aria-label="Dashboard navigation">
		<div class="brand-block">
			<div class="brand">Home dashboard</div>
			{#if status_text}<div class="rail-status">{status_text}</div>{/if}
		</div>
		<nav class="primary-nav" aria-label="Primary">
			{#each links as link (link.route)}
				<a
					class="nav-item"
					aria-current={active_route === link.route ? 'page' : undefined}
					href={link.href}>{link.label}</a
				>
			{/each}
		</nav>
		{#if rail_content}{@render rail_content()}{/if}
	</aside>

	<main class:chat-main={main_mode === 'chat'}>
		{#if children}{@render children()}{/if}
	</main>
</div>

<nav class="mobile-nav" aria-label="Primary mobile">
	{#each links as link (link.route)}
		<a aria-current={active_route === link.route ? 'page' : undefined} href={link.href}
			>{link.label}</a
		>
	{/each}
</nav>

<style>
	:global(*) {
		box-sizing: border-box;
	}

	a {
		min-height: var(--size-control-min);
	}

	.app-shell {
		min-height: 100vh;
		display: grid;
		grid-template-columns: var(--layout-shell-columns);
		max-width: var(--size-content-max);
		margin: 0 auto;
	}

	.app-rail {
		background: var(--color-surface);
		border-right: var(--size-border) solid var(--color-border);
		padding: var(--space-4);
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
	}

	.brand {
		font-size: var(--font-size-lg);
		font-weight: var(--font-weight-strong);
		line-height: var(--line-height-tight);
	}

	.rail-status {
		color: var(--color-text-muted);
		font-size: var(--font-size-sm);
	}

	.primary-nav {
		display: grid;
		gap: var(--space-2);
	}

	.nav-item {
		display: flex;
		align-items: center;
		padding: var(--space-3);
		border-radius: var(--radius-sm);
		color: var(--color-text);
		text-decoration: none;
	}

	.nav-item[aria-current='page'] {
		background: var(--color-accent-muted);
		color: var(--color-accent-strong);
		font-weight: var(--font-weight-medium);
	}

	main {
		min-width: 0;
	}

	.mobile-nav {
		display: none;
	}

	@media (max-width: 700px) {
		.app-shell {
			display: block;
			padding-bottom: calc(var(--size-control-min) + env(safe-area-inset-bottom));
		}

		.app-rail {
			display: none;
		}

		main.chat-main {
			height: calc(100vh - var(--size-control-min) - env(safe-area-inset-bottom));
			min-height: 0;
		}

		.mobile-nav {
			position: fixed;
			inset: auto 0 0;
			display: grid;
			grid-template-columns: var(--layout-mobile-nav-columns);
			background: var(--color-surface);
			border-top: var(--size-border) solid var(--color-border);
			padding-bottom: env(safe-area-inset-bottom);
			z-index: var(--layer-navigation);
		}

		.mobile-nav a {
			display: grid;
			place-items: center;
			color: var(--color-text-muted);
			text-decoration: none;
			font-size: var(--font-size-xs);
		}

		.mobile-nav a[aria-current='page'] {
			color: var(--color-accent-strong);
			font-weight: var(--font-weight-strong);
		}
	}
</style>
