import { SvelteDate } from 'svelte/reactivity';

export function range_end(range_start: Date): SvelteDate {
	const result = new SvelteDate(range_start);
	result.setDate(result.getDate() + 7);
	return result;
}
