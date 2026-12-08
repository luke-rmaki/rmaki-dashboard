import { get_tasks_response } from './get-tasks-response';
import { invalid_twos_request } from './invalid-twos-request';
import { mutation_schema } from './schemas';
import type { TwosEndpointService } from './types';

export async function twos_response(
	request: Request,
	service: TwosEndpointService
): Promise<Response> {
	if (request.method === 'GET') return get_tasks_response(request, service);
	if (request.method !== 'POST') {
		return Response.json({ error: { code: 'METHOD_NOT_ALLOWED' } }, { status: 405 });
	}

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return invalid_twos_request();
	}
	const operation = mutation_schema.safeParse(body);
	if (!operation.success) return invalid_twos_request();

	try {
		const result = await service.apply_mutation(operation.data);
		const status = result.outcome === 'confirmed' ? 200 : result.outcome === 'conflict' ? 409 : 202;
		return Response.json(result, {
			status,
			headers: { 'cache-control': 'private, no-store' }
		});
	} catch {
		return Response.json(
			{ error: { code: 'TWOS_UNAVAILABLE', message: 'Twos mutation could not be processed' } },
			{ status: 503 }
		);
	}
}
