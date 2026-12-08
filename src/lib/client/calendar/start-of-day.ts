import { SvelteDate } from 'svelte/reactivity';

export function start_of_day(value: Date): SvelteDate {
	const result = new SvelteDate(value);
	result.setHours(0, 0, 0, 0);
	return result;
}
