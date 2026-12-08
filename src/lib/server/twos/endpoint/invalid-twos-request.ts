export function invalid_twos_request(): Response {
	return Response.json(
		{ error: { code: 'INVALID_TWOS_REQUEST', message: 'Invalid Twos request' } },
		{ status: 400 }
	);
}
