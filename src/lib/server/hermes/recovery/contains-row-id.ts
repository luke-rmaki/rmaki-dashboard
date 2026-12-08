export function contains_row_id(value: unknown, row_id: number): boolean {
	if (Array.isArray(value)) return value.some((entry) => contains_row_id(entry, row_id));
	if (!value || typeof value !== 'object') return false;
	for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
		if ((key === 'row_id' || key === 'user_row_id') && entry === row_id) return true;
		if (contains_row_id(entry, row_id)) return true;
	}
	return false;
}
