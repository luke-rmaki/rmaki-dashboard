import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '../../styles/tokens.css';
import AppShell from './AppShell.svelte';

describe('AppShell', () => {
	it('provides one active shared navigation model at phone and tablet widths', async () => {
		render(AppShell, { active_route: 'twos', status_text: 'Connected' });

		const current_links = page.getByRole('link', { name: 'Twos', exact: true });
		expect(await current_links.all()).toHaveLength(1);
		for (const link of await current_links.all()) {
			await expect.element(link).toHaveAttribute('aria-current', 'page');
		}
		const visible_current_link = Array.from(
			document.querySelectorAll<HTMLAnchorElement>('a[aria-current="page"]')
		).find((link) => getComputedStyle(link).display !== 'none' && link.getClientRects().length > 0);
		expect(visible_current_link?.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
		expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
	});
});
