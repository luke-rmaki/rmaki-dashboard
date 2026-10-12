import { z } from 'zod';
import type { CalendarResult } from './service';

const calendar_tool_input_schema = z
	.object({
		start: z.string().datetime({ offset: true }),
		end: z.string().datetime({ offset: true }),
		max_results: z.number().int().min(1).max(100).default(50)
	})
	.strict();

export const calendar_read_tool = {
	name: 'calendar.read_events',
	description:
		'Read up to 100 Google Calendar events from a date range of 31 days or less. This tool cannot modify calendar data.',
	input_schema: {
		type: 'object',
		additionalProperties: false,
		required: ['start', 'end'],
		properties: {
			start: { type: 'string', format: 'date-time' },
			end: { type: 'string', format: 'date-time' },
			max_results: { type: 'integer', minimum: 1, maximum: 100, default: 50 }
		}
	}
} as const;

export type CalendarToolService = {
	get_events(range: { start: Date; end: Date }): Promise<CalendarResult>;
};

export async function execute_calendar_read(input: unknown, service: CalendarToolService) {
	const parsed_input = calendar_tool_input_schema.safeParse(input);
	if (!parsed_input.success) throw new Error('Invalid Calendar tool input');
	const start = new Date(parsed_input.data.start);
	const end = new Date(parsed_input.data.end);
	const range_ms = end.getTime() - start.getTime();
	if (range_ms <= 0) throw new Error('Calendar range must end after it starts');
	if (range_ms > 31 * 24 * 60 * 60 * 1000) {
		throw new Error('Calendar range cannot exceed 31 days');
	}

	const result = await service.get_events({ start, end });
	const events = result.events.slice(0, parsed_input.data.max_results);
	return {
		source: result.freshness.source,
		freshness: result.freshness,
		requested_range: {
			start: start.toISOString(),
			end: end.toISOString()
		},
		events,
		truncated: result.events.length > events.length
	};
}
