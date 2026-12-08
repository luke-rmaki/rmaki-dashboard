import { BoundaryError } from './boundary-error';

export function boundary_error_response(error: unknown): Response {
	if (error instanceof BoundaryError) {
		return Response.json(error.to_public_error(), { status: error.status });
	}
	return Response.json(
		{ error: { code: 'INTERNAL_ERROR', message: 'The request could not be completed' } },
		{ status: 500 }
	);
}
