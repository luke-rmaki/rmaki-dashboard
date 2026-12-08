import type { HermesSessionSummary } from '../../components/chat/types';
import { as_record } from './as-record';
import { text_value } from './text-value';

export function normalize_sessions(value: unknown): HermesSessionSummary[] {
	const result = as_record(value);
	const raw_sessions = Array.isArray(value)
		? value
		: Array.isArray(result.sessions)
			? result.sessions
			: [];
	return raw_sessions.flatMap((entry) => {
		const session = as_record(entry);
		const id = text_value(session.id, text_value(session.session_id));
		if (!id) return [];
		const raw_status = text_value(session.status, 'idle');
		const status: HermesSessionSummary['status'] =
			raw_status === 'streaming' || raw_status === 'running'
				? 'streaming'
				: raw_status === 'waiting'
					? 'waiting'
					: raw_status === 'failed'
						? 'failed'
						: 'idle';
		return [
			{
				id,
				title: text_value(session.title, 'Untitled session'),
				status,
				detail: status === 'streaming' ? 'Streaming now' : text_value(session.detail, 'Ready')
			}
		];
	});
}
