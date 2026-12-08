import { describe, expect, it } from 'vitest';
import { event_day } from './event-day';
import { event_time } from './event-time';
import { fetched_label } from './fetched-label';
import type { CalendarViewEvent } from './types';

const event: CalendarViewEvent = {
	id: 'event-1',
	calendar_id: 'calendar-1',
	title: 'Dinner',
	start: '2026-03-18T18:30:00',
	end: '2026-03-18T19:30:00',
	all_day: false
};

describe('CalendarView labels', () => {
	it('formats event days and timed starts', () => {
		expect(event_day(event)).toBe(
			new Intl.DateTimeFormat(undefined, {
				weekday: 'short',
				month: 'short',
				day: 'numeric'
			}).format(new Date(event.start))
		);
		expect(event_time(event)).toBe(
			new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(
				new Date(event.start)
			)
		);
	});

	it('uses local midnight for all-day event days and labels their time', () => {
		const all_day_event = { ...event, start: '2026-03-18', all_day: true };
		expect(event_day(all_day_event)).toBe(
			new Intl.DateTimeFormat(undefined, {
				weekday: 'short',
				month: 'short',
				day: 'numeric'
			}).format(new Date('2026-03-18T00:00:00'))
		);
		expect(event_time(all_day_event)).toBe('All day');
	});

	it('formats fetched timestamps and retains the missing fallback', () => {
		const fetched_at = '2026-03-18T18:30:00';
		expect(fetched_label(fetched_at)).toBe(
			new Intl.DateTimeFormat(undefined, {
				month: 'short',
				day: 'numeric',
				hour: 'numeric',
				minute: '2-digit'
			}).format(new Date(fetched_at))
		);
		expect(fetched_label(undefined)).toBe('an earlier refresh');
	});
});
