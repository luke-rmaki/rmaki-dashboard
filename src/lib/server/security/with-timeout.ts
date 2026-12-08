export async function with_timeout<T>(
	operation: (signal: AbortSignal) => Promise<T>,
	timeout_ms: number
): Promise<T> {
	const abort_controller = new AbortController();
	const timeout_handle = setTimeout(() => abort_controller.abort(), timeout_ms);
	try {
		return await operation(abort_controller.signal);
	} finally {
		clearTimeout(timeout_handle);
	}
}
