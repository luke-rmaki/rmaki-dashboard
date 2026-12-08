export type JsonRecord = Record<string, unknown>;

export function as_record(value: unknown): JsonRecord {
	return value && typeof value === 'object' && !Array.isArray(value) ? (value as JsonRecord) : {};
}
