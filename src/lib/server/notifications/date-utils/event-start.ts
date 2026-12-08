export function event_start(value: string, all_day: boolean): Date {
	return new Date(all_day && !value.includes('T') ? `${value}T00:00:00` : value);
}
