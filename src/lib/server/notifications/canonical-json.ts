export function canonical_json(value: unknown): string {
	if (Array.isArray(value)) return `[${value.map(canonical_json).join(',')}]`;
	if (value && typeof value === 'object') {
		return `{${Object.entries(value)
			.sort(([left], [right]) => left.localeCompare(right))
			.map(([key, entry]) => `${JSON.stringify(key)}:${canonical_json(entry)}`)
			.join(',')}}`;
	}
	return JSON.stringify(value);
}
