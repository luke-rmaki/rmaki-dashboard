import type { RequestHandler } from './$types';
import { twos_response } from '../../../lib/server/twos/endpoint';
import { twos_service } from '../../../lib/server/twos/runtime';

export const GET: RequestHandler = ({ request }) => twos_response(request, twos_service);
export const POST: RequestHandler = ({ request }) => twos_response(request, twos_service);
