import type { RequestHandler } from './$types';
import { get_hermes_service } from '../../../../lib/server/hermes/service';
import { hermes_event_response } from '../../../../lib/server/hermes/sse';

export const GET: RequestHandler = ({ request }) =>
	hermes_event_response(request, get_hermes_service());
