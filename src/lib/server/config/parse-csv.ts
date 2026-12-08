export function parse_csv(name: string, value: string): string[] {
	const entries = value
		.split(',')
		.map((entry) => entry.trim())
		.filter(Boolean);
	if (entries.length === 0) {
		throw new Error(`Invalid server configuration: ${name}: must contain at least one value`);
	}
	return entries;
}
