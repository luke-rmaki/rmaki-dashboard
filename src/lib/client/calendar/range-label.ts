import { SvelteDate } from 'svelte/reactivity';

export function range_label(range_start: Date, range_end: Date): string {
	const formatter = new Intl.DateTimeFormat(undefined, {
		month: 'short',
		day: 'numeric',
		year: 'numeric'
	});
	return `${formatter.format(range_start)} - ${formatter.format(new SvelteDate(range_end.getTime() - 1))}`;
}
