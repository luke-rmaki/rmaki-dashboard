import { BoundaryError } from './boundary-error';

export async function read_bounded_text(request: Request, max_bytes: number): Promise<string> {
	const content_length = request.headers.get('content-length');
	if (content_length) {
		const declared_bytes = Number(content_length);
		if (!Number.isFinite(declared_bytes) || declared_bytes < 0) {
			throw new BoundaryError(400, 'INVALID_CONTENT_LENGTH', 'Invalid content length');
		}
		if (declared_bytes > max_bytes) {
			throw new BoundaryError(413, 'PAYLOAD_TOO_LARGE', 'Payload is too large');
		}
	}

	if (!request.body) throw new BoundaryError(400, 'MISSING_BODY', 'Request body is required');
	const reader = request.body.getReader();
	const chunks: Uint8Array[] = [];
	let total_bytes = 0;
	while (true) {
		const { done, value } = await reader.read();
		if (done) break;
		total_bytes += value.byteLength;
		if (total_bytes > max_bytes) {
			await reader.cancel();
			throw new BoundaryError(413, 'PAYLOAD_TOO_LARGE', 'Payload is too large');
		}
		chunks.push(value);
	}

	const joined_bytes = new Uint8Array(total_bytes);
	let write_offset = 0;
	for (const chunk of chunks) {
		joined_bytes.set(chunk, write_offset);
		write_offset += chunk.byteLength;
	}
	return new TextDecoder('utf-8', { fatal: true }).decode(joined_bytes);
}
