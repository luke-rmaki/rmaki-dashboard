export function text_value(value: unknown, fallback = ''): string {
	return typeof value === 'string' ? value : fallback;
}
