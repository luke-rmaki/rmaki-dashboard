import { z } from 'zod';
import { BoundaryError } from './boundary-error';
import { default_payload_limit } from './constants';
import { read_bounded_text } from './read-bounded-text';

export async function read_validated_json<T>(
	request: Request,
	schema: z.ZodType<T>,
	max_bytes = default_payload_limit
): Promise<T> {
	const content_type = request.headers.get('content-type')?.split(';', 1)[0]?.trim();
	if (content_type !== 'application/json') {
		throw new BoundaryError(415, 'INVALID_CONTENT_TYPE', 'Content type must be application/json');
	}

	let raw_value: unknown;
	try {
		raw_value = JSON.parse(await read_bounded_text(request, max_bytes));
	} catch (error) {
		if (error instanceof BoundaryError) throw error;
		throw new BoundaryError(400, 'INVALID_JSON', 'Invalid JSON');
	}

	const parsed_result = schema.safeParse(raw_value);
	if (!parsed_result.success) {
		throw new BoundaryError(422, 'INVALID_INPUT', 'Invalid input');
	}
	return parsed_result.data;
}
