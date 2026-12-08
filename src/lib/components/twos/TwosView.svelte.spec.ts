import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import TwosView from './TwosView.svelte';
import type { TwosViewTask } from './types';

const task: TwosViewTask = {
	id: 'thing-1',
	list_id: 'list-1',
	type: 'todo',
	text: 'Call dentist',
	completed: false,
	canceled: false,
	created: '2026-10-08T08:00:00Z',
	updated: '2026-10-08T09:00:00Z'
};

describe('TwosView', () => {
	it('submits completion and presents the confirmed result', async () => {
		const toggle = vi.fn();
		const view = render(TwosView, {
			tasks: [task],
			status: 'ready',
			freshness_status: 'current',
			mutation_states: {},
			on_toggle: toggle
		});

		await page.getByRole('checkbox', { name: 'Call dentist' }).click();
		expect(toggle).toHaveBeenCalledWith(task, true);

		await view.rerender({
			tasks: [{ ...task, completed: true }],
			status: 'ready',
			freshness_status: 'current',
			mutation_states: { 'thing-1': { status: 'confirmed' } },
			on_toggle: toggle
		});
		await expect.element(page.getByText('Synced')).toBeVisible();
		await expect.element(page.getByRole('checkbox', { name: 'Call dentist' })).toBeChecked();
	});

	it('keeps rejected and offline work visible with conflict and retry controls', async () => {
		const retry = vi.fn();
		render(TwosView, {
			tasks: [task, { ...task, id: 'thing-2', text: 'Buy milk' }],
			status: 'ready',
			freshness_status: 'stale',
			mutation_states: {
				'thing-1': { status: 'conflict', message: 'Task changed in Twos' },
				'thing-2': { status: 'failed', message: 'Offline before synchronization' }
			},
			on_retry: retry
		});

		await expect.element(page.getByText(/cached Twos data/i)).toBeVisible();
		await expect.element(page.getByText('Task changed in Twos')).toBeVisible();
		await expect.element(page.getByText('Offline before synchronization')).toBeVisible();
		const retry_buttons = page.getByRole('button', { name: 'Retry' });
		await expect.element(retry_buttons.first()).toBeVisible();
		await retry_buttons.first().click();
		expect(retry).toHaveBeenCalledWith('thing-1');
		expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
	});

	it('shows pending and unavailable states without claiming synchronization', async () => {
		const view = render(TwosView, {
			tasks: [task],
			status: 'ready',
			freshness_status: 'current',
			mutation_states: { 'thing-1': { status: 'pending' } }
		});
		await expect.element(page.getByText('Pending')).toBeVisible();
		await expect.element(page.getByRole('checkbox', { name: 'Call dentist' })).toBeDisabled();

		await view.rerender({
			tasks: [],
			status: 'unavailable',
			freshness_status: 'current',
			mutation_states: {}
		});
		await expect.element(page.getByText('Twos is unavailable')).toBeVisible();
	});
});
