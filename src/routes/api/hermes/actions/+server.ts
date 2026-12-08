import type { RequestHandler } from './$types';
import { hermes_action_response } from '../../../../lib/server/hermes/actions';
import { get_hermes_service } from '../../../../lib/server/hermes/service';

export const POST: RequestHandler = ({ request }) =>
	hermes_action_response(request, get_hermes_service());
