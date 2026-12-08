export function freshness_label(value: string | undefined): string {
	if (!value) return 'an earlier refresh';
	return new Intl.DateTimeFormat(undefined, {
		month: 'short',
		day: 'numeric',
		hour: 'numeric',
		minute: '2-digit'
	}).format(new Date(value));
}
