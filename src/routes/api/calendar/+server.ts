import type { RequestHandler } from './$types';
import { calendar_response } from '../../../lib/server/calendar/endpoint';
import { calendar_service } from '../../../lib/server/calendar/runtime';

export const GET: RequestHandler = ({ request }) => calendar_response(request, calendar_service);
