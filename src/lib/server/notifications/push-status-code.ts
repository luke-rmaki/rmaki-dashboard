export function push_status_code(error: unknown): number | undefined {
	if (!error || typeof error !== 'object' || !('statusCode' in error)) return undefined;
	return typeof error.statusCode === 'number' ? error.statusCode : undefined;
}
