import { z } from 'zod';
import type { TwosMutationOperation } from './mutation-coordinator';
import type { TwosTasksResult } from './service';

const mutation_id = z.string().min(1).max(128);
const thing_id = z.string().min(1).max(256);
const update_payload = z
	.object({
		text: z.string().trim().min(1).max(2_000).optional(),
		completed: z.boolean().optional(),
		canceled: z.boolean().optional(),
		list_id: z.string().min(1).max(256).optional()
	})
	.strict()
	.refine((value) => Object.keys(value).length > 0);

const mutation_schema = z.discriminatedUnion('operation', [
	z
		.object({
			id: mutation_id,
			operation: z.literal('create_task'),
			list_id: z.string().min(1).max(256),
			payload: z.object({ text: z.string().trim().min(1).max(2_000) }).strict()
		})
		.strict(),
	z
		.object({
			id: mutation_id,
			operation: z.literal('update_task'),
			thing_id,
			list_id: z.string().min(1).max(256).optional(),
			expected_updated: z.string().datetime({ offset: true }),
			payload: update_payload
		})
		.strict(),
	z
		.object({
			id: mutation_id,
			operation: z.literal('set_reminder'),
			thing_id,
			expected_updated: z.string().datetime({ offset: true }),
			payload: z.object({ date: z.string().datetime({ offset: true }) }).strict()
		})
		.strict(),
	z
		.object({
			id: mutation_id,
			operation: z.literal('remove_reminder'),
			thing_id,
			expected_updated: z.string().datetime({ offset: true }),
			payload: z.object({}).strict()
		})
		.strict()
]);

const query_schema = z.object({
	limit: z.coerce.number().int().min(1).max(200).default(50),
	list_id: z.string().min(1).max(256).optional(),
	completed: z
		.enum(['true', 'false'])
		.transform((value) => value === 'true')
		.optional()
});

export type TwosEndpointService = {
	get_tasks(input: {
		limit: number;
		list_id?: string;
		completed?: boolean;
	}): Promise<TwosTasksResult>;
	apply_mutation(operation: TwosMutationOperation): Promise<{
		outcome: unknown;
		response?: unknown;
		duplicate: boolean;
	}>;
};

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
		return invalid_request();
	}
	const operation = mutation_schema.safeParse(body);
	if (!operation.success) return invalid_request();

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

async function get_tasks_response(
	request: Request,
	service: TwosEndpointService
): Promise<Response> {
	const url = new URL(request.url);
	const query = query_schema.safeParse({
		limit: url.searchParams.get('limit') ?? undefined,
		list_id: url.searchParams.get('list_id') ?? undefined,
		completed: url.searchParams.get('completed') ?? undefined
	});
	if (!query.success) return invalid_request();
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

function invalid_request(): Response {
	return Response.json(
		{ error: { code: 'INVALID_TWOS_REQUEST', message: 'Invalid Twos request' } },
		{ status: 400 }
	);
}
