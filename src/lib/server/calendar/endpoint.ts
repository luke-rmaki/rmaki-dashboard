import { z } from 'zod';
import type { CalendarResult } from './service';

const calendar_query_schema = z.object({
	start: z.string().datetime({ offset: true }),
	end: z.string().datetime({ offset: true })
});

export type CalendarEndpointService = {
	get_events(range: { start: Date; end: Date }): Promise<CalendarResult>;
};

export async function calendar_response(
	request: Request,
	service: CalendarEndpointService
): Promise<Response> {
	const url = new URL(request.url);
	const parsed_query = calendar_query_schema.safeParse({
		start: url.searchParams.get('start'),
		end: url.searchParams.get('end')
	});
	if (!parsed_query.success) {
		return Response.json(
			{ error: { code: 'INVALID_RANGE', message: 'Choose a valid calendar date range' } },
			{ status: 400 }
		);
	}
	const range = {
		start: new Date(parsed_query.data.start),
		end: new Date(parsed_query.data.end)
	};
	const range_ms = range.end.getTime() - range.start.getTime();
	if (range_ms <= 0 || range_ms > 31 * 24 * 60 * 60 * 1000) {
		return Response.json(
			{ error: { code: 'INVALID_RANGE', message: 'Choose a range of 31 days or less' } },
			{ status: 400 }
		);
	}

	try {
		return Response.json(await service.get_events(range), {
			headers: { 'cache-control': 'private, no-store' }
		});
	} catch {
		return Response.json(
			{ error: { code: 'CALENDAR_UNAVAILABLE', message: 'Calendar data is unavailable' } },
			{ status: 503 }
		);
	}
}
