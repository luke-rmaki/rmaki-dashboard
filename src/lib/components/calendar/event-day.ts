import type { CalendarViewEvent } from './types';

export function event_day(event: CalendarViewEvent): string {
	const date = event.all_day ? new Date(`${event.start}T00:00:00`) : new Date(event.start);
	return new Intl.DateTimeFormat(undefined, {
		weekday: 'short',
		month: 'short',
		day: 'numeric'
	}).format(date);
}
