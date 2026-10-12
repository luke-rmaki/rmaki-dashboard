import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import NotificationSettings from './NotificationSettings.svelte';

const preferences = { hermes: true, calendar: true, twos: true, sync_failures: true };

describe('NotificationSettings', () => {
	it('shows explicit permission denial without presenting an active subscription', async () => {
		const client = {
			load: vi.fn().mockResolvedValue({ state: 'idle' }),
			enable: vi.fn().mockResolvedValue({ state: 'denied' }),
			update_preferences: vi.fn(),
			disable: vi.fn()
		};
		render(NotificationSettings, { client });
		await page.getByRole('button', { name: 'Enable notifications' }).click();

		await expect.element(page.getByText('Notifications blocked')).toBeVisible();
		expect(client.enable).toHaveBeenCalledWith(preferences);
	});

	it('shows delivery state and persists category opt-out', async () => {
		const client = {
			load: vi.fn().mockResolvedValue({
				state: 'active',
				id: 'device-1',
				preferences,
				last_success_at: '2026-10-09T12:00:00Z'
			}),
			enable: vi.fn(),
			update_preferences: vi.fn().mockResolvedValue({
				state: 'active',
				id: 'device-1',
				preferences: { ...preferences, calendar: false },
				last_success_at: '2026-10-09T12:00:00Z'
			}),
			disable: vi.fn()
		};
		render(NotificationSettings, { client });
		await expect.element(page.getByText('Notifications enabled')).toBeVisible();
		await page.getByRole('checkbox', { name: 'Upcoming Calendar events' }).click();

		expect(client.update_preferences).toHaveBeenCalledWith({ ...preferences, calendar: false });
		await expect.element(page.getByText(/Last delivered/)).toBeVisible();
	});
});
