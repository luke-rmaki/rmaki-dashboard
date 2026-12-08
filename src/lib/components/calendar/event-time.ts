import type { CalendarViewEvent } from './types';

export function event_time(event: CalendarViewEvent): string {
	if (event.all_day) return 'All day';
	return new Intl.DateTimeFormat(undefined, {
		hour: 'numeric',
		minute: '2-digit'
	}).format(new Date(event.start));
}
