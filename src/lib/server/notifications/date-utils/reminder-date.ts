export function reminder_date(payload: unknown): Date | undefined {
	if (!payload || typeof payload !== 'object' || !('date' in payload)) return undefined;
	const value = payload.date;
	if (typeof value !== 'string') return undefined;
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? undefined : date;
}
