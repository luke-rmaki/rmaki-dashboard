import type { Diagnostics } from '../diagnostics';
import type { CalendarEvent, CalendarRange, GoogleCalendarAdapter } from './adapter';

export type CalendarSnapshotRepository = {
	get(
		source: 'google_calendar',
		cache_key: string
	):
		| {
				payload: unknown;
				fetched_at: Date;
				last_success_at: Date | null;
		  }
		| undefined;
	upsert(input: {
		source: 'google_calendar';
		cache_key: string;
		payload: unknown;
		fetched_at: Date;
		last_success_at: Date;
	}): unknown;
};

export type CalendarResult = {
	events: CalendarEvent[];
	freshness: {
		status: 'current' | 'stale';
		source: 'google_calendar';
		fetched_at: string;
	};
};

function cache_key(range: CalendarRange): string {
	return `${range.start.toISOString()}:${range.end.toISOString()}`;
}

function cached_events(payload: unknown): CalendarEvent[] | undefined {
	if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return undefined;
	const events = (payload as Record<string, unknown>).events;
	return Array.isArray(events) ? (events as CalendarEvent[]) : undefined;
}

export class CalendarService {
	constructor(
		private readonly adapter: GoogleCalendarAdapter,
		private readonly snapshots: CalendarSnapshotRepository,
		private readonly diagnostics?: Diagnostics
	) {}

	async get_events(range: CalendarRange): Promise<CalendarResult> {
		const key = cache_key(range);
		try {
			const events = await this.adapter.list_events(range);
			const fetched_at = new Date();
			this.snapshots.upsert({
				source: 'google_calendar',
				cache_key: key,
				payload: { events },
				fetched_at,
				last_success_at: fetched_at
			});
			this.diagnostics?.record('integration.refresh', {
				source: 'google_calendar',
				freshness: 'current',
				outcome: 'success',
				item_count: events.length
			});
			return {
				events,
				freshness: {
					status: 'current',
					source: 'google_calendar',
					fetched_at: fetched_at.toISOString()
				}
			};
		} catch {
			const snapshot = this.snapshots.get('google_calendar', key);
			const events = snapshot ? cached_events(snapshot.payload) : undefined;
			if (!snapshot || !events) {
				this.diagnostics?.record('integration.refresh', {
					source: 'google_calendar',
					freshness: 'unavailable',
					outcome: 'failed'
				});
				throw new Error('Calendar data is unavailable');
			}
			this.diagnostics?.record('integration.refresh', {
				source: 'google_calendar',
				freshness: 'stale',
				outcome: 'fallback',
				item_count: events.length
			});
			return {
				events,
				freshness: {
					status: 'stale',
					source: 'google_calendar',
					fetched_at: snapshot.fetched_at.toISOString()
				}
			};
		}
	}
}
