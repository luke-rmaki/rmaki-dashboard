import { boundary_error_response, read_validated_json } from '../../security';
import { execute_action } from './execute-action';
import { action_schema, type HermesAction } from './schema';
import type { HermesActionService } from './types';

export async function hermes_action_response(
	request: Request,
	service: HermesActionService
): Promise<Response> {
	let action: HermesAction;
	try {
		action = await read_validated_json(request, action_schema, 16 * 1024);
	} catch (error) {
		return boundary_error_response(error);
	}

	try {
		await service.connect();
		return Response.json({ result: await execute_action(service, action) });
	} catch (error) {
		if (error instanceof Error && /active|uncertain/i.test(error.message)) {
			return Response.json(
				{ error: { code: 'SESSION_CONFLICT', message: 'Session state must be reconciled first' } },
				{ status: 409 }
			);
		}
		return Response.json(
			{ error: { code: 'HERMES_UNAVAILABLE', message: 'Hermes action could not be completed' } },
			{ status: 503 }
		);
	}
}
