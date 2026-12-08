export const private_headers = { 'cache-control': 'private, no-store' };

export function notification_json(body: unknown, status = 200): Response {
	return Response.json(body, { status, headers: private_headers });
}
