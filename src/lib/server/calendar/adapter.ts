import { z } from 'zod';

const google_event_schema = z.object({
	id: z.string().min(1),
	summary: z.string().optional(),
	location: z.string().optional(),
	start: z.object({ date: z.string().optional(), dateTime: z.string().optional() }),
	end: z.object({ date: z.string().optional(), dateTime: z.string().optional() }),
	updated: z.string().optional()
});

const google_page_schema = z.object({
	items: z.array(google_event_schema).default([]),
	nextPageToken: z.string().optional()
});

export type CalendarRange = {
	start: Date;
	end: Date;
};

export type CalendarEvent = {
	id: string;
	calendar_id: string;
	title: string;
	start: string;
	end: string;
	all_day: boolean;
	updated_at?: string;
	location?: string;
};

type GoogleCalendarAdapterOptions = {
	calendar_ids: string[];
	get_access_token: () => Promise<string>;
	fetch?: typeof fetch;
	timeout_ms?: number;
	max_events?: number;
};

const maximum_range_ms = 31 * 24 * 60 * 60 * 1000;

export class GoogleCalendarAdapter {
	readonly #calendar_ids: string[];
	readonly #get_access_token: () => Promise<string>;
	readonly #fetch: typeof fetch;
	readonly #timeout_ms: number;
	readonly #max_events: number;

	constructor(options: GoogleCalendarAdapterOptions) {
		if (options.calendar_ids.length === 0) throw new Error('At least one calendar is required');
		this.#calendar_ids = [...options.calendar_ids];
		this.#get_access_token = options.get_access_token;
		this.#fetch = options.fetch ?? fetch;
		this.#timeout_ms = options.timeout_ms ?? 10_000;
		this.#max_events = options.max_events ?? 250;
	}

	async list_events(range: CalendarRange): Promise<CalendarEvent[]> {
		const range_ms = range.end.getTime() - range.start.getTime();
		if (!Number.isFinite(range_ms) || range_ms <= 0) {
			throw new Error('Calendar range must end after it starts');
		}
		if (range_ms > maximum_range_ms) throw new Error('Calendar range cannot exceed 31 days');

		let access_token: string;
		try {
			access_token = await this.#get_access_token();
			if (!access_token) throw new Error('Missing access token');
		} catch {
			throw new Error('Calendar authorization failed');
		}

		const events: CalendarEvent[] = [];
		for (const calendar_id of this.#calendar_ids) {
			let page_token: string | undefined;
			do {
				const remaining_events = this.#max_events - events.length;
				if (remaining_events <= 0) break;
				const url = new URL(
					`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendar_id)}/events`
				);
				url.searchParams.set('singleEvents', 'true');
				url.searchParams.set('orderBy', 'startTime');
				url.searchParams.set('timeMin', range.start.toISOString());
				url.searchParams.set('timeMax', range.end.toISOString());
				url.searchParams.set('maxResults', String(Math.min(250, remaining_events)));
				if (page_token) url.searchParams.set('pageToken', page_token);

				const page = await this.#fetch_page(url, access_token);
				for (const event of page.items) {
					const start = event.start.dateTime ?? event.start.date;
					const end = event.end.dateTime ?? event.end.date;
					if (!start || !end) continue;
					events.push({
						id: event.id,
						calendar_id,
						title: event.summary?.trim() || 'Untitled event',
						start,
						end,
						all_day: Boolean(event.start.date && !event.start.dateTime),
						...(event.updated ? { updated_at: event.updated } : {}),
						...(event.location ? { location: event.location } : {})
					});
					if (events.length >= this.#max_events) break;
				}
				page_token = page.nextPageToken;
			} while (page_token && events.length < this.#max_events);
			if (events.length >= this.#max_events) break;
		}
		return events.sort((left, right) => left.start.localeCompare(right.start));
	}

	async #fetch_page(url: URL, access_token: string): Promise<z.infer<typeof google_page_schema>> {
		const abort_controller = new AbortController();
		const timeout_handle = setTimeout(
			() => abort_controller.abort(new Error('Calendar request timed out')),
			this.#timeout_ms
		);
		try {
			const response = await this.#fetch(url, {
				headers: { authorization: `Bearer ${access_token}`, accept: 'application/json' },
				signal: abort_controller.signal
			});
			if (!response.ok) {
				if (response.status === 401 || response.status === 403) {
					throw new Error('Calendar authorization failed');
				}
				throw new Error('Calendar request failed');
			}
			return google_page_schema.parse(await response.json());
		} catch (error) {
			if (abort_controller.signal.aborted) {
				throw new Error('Calendar request timed out', { cause: error });
			}
			if (error instanceof Error && error.message === 'Calendar authorization failed') throw error;
			if (error instanceof z.ZodError) {
				throw new Error('Calendar returned an invalid response', { cause: error });
			}
			throw new Error('Calendar request failed', { cause: error });
		} finally {
			clearTimeout(timeout_handle);
		}
	}
}
