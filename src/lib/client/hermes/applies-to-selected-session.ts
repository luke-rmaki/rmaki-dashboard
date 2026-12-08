import type { JsonRecord } from './as-record';
import { text_value } from './text-value';

export function applies_to_selected_session(
	payload: JsonRecord,
	selected_session_id: string | undefined
): boolean {
	const event_session_id = text_value(payload.session_id);
	return !event_session_id || event_session_id === selected_session_id;
}
