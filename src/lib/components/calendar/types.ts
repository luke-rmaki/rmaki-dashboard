export type CalendarViewEvent = {
	id: string;
	calendar_id: string;
	title: string;
	start: string;
	end: string;
	all_day: boolean;
	updated_at?: string;
	location?: string;
};
