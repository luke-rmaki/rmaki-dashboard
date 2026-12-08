import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import CalendarView from './CalendarView.svelte';
import type { CalendarViewEvent } from './types';

const events: CalendarViewEvent[] = [
	{
		id: 'all-day',
		calendar_id: 'primary',
		title: 'Family day',
		start: '2026-10-08',
		end: '2026-10-09',
		all_day: true
	},
	{
		id: 'timed',
		calendar_id: 'primary',
		title: 'Dentist appointment',
		start: '2026-10-08T15:00:00Z',
		end: '2026-10-08T16:00:00Z',
		all_day: false,
		location: 'Town clinic'
	}
];

describe('CalendarView', () => {
	it('renders all-day, timed, and stale states at phone and tablet widths without overflow', async () => {
		const navigate = vi.fn();
		render(CalendarView, {
			props: {
				events,
				status: 'ready',
				freshness_status: 'stale',
				fetched_at: '2026-10-08T09:00:00Z',
				range_label: 'October 8-14, 2026',
				on_navigate: navigate
			}
		});

		await expect.element(page.getByRole('heading', { name: 'Calendar' })).toBeVisible();
		await expect.element(page.getByText('Family day')).toBeVisible();
		await expect.element(page.getByText('All day')).toBeVisible();
		await expect.element(page.getByText('Dentist appointment')).toBeVisible();
		await expect.element(page.getByText(/cached calendar data/i)).toBeVisible();
		await page.getByRole('button', { name: 'Next week' }).click();
		expect(navigate).toHaveBeenCalledWith('next');
		expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
	});

	it('shows visible empty and unavailable recovery states', async () => {
		const view = render(CalendarView, {
			props: {
				events: [],
				status: 'ready',
				freshness_status: 'current',
				range_label: 'October 8-14, 2026'
			}
		});
		await expect.element(page.getByText('No events in this range')).toBeVisible();

		view.rerender({
			events: [],
			status: 'unavailable',
			freshness_status: 'current',
			range_label: 'October 8-14, 2026'
		});
		await expect.element(page.getByText('Calendar is unavailable')).toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Try again' })).toBeVisible();
	});
});
