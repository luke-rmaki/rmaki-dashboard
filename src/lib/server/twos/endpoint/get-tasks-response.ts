import { invalid_twos_request } from './invalid-twos-request';
import { query_schema } from './schemas';
import type { TwosEndpointService } from './types';

export async function get_tasks_response(
	request: Request,
	service: TwosEndpointService
): Promise<Response> {
	const url = new URL(request.url);
	const query = query_schema.safeParse({
		limit: url.searchParams.get('limit') ?? undefined,
		list_id: url.searchParams.get('list_id') ?? undefined,
		completed: url.searchParams.get('completed') ?? undefined
	});
	if (!query.success) return invalid_twos_request();
	try {
		return Response.json(await service.get_tasks(query.data), {
			headers: { 'cache-control': 'private, no-store' }
		});
	} catch {
		return Response.json(
			{ error: { code: 'TWOS_UNAVAILABLE', message: 'Twos data is unavailable' } },
			{ status: 503 }
		);
	}
}
