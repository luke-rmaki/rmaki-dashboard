import type { ChatTimelineItem } from '../../components/chat/types';
import { as_record } from './as-record';
import { text_value } from './text-value';

export function normalize_history(value: unknown): ChatTimelineItem[] {
	const result = as_record(value);
	const raw_messages = Array.isArray(result.messages)
		? result.messages
		: Array.isArray(result.history)
			? result.history
			: [];
	return raw_messages.flatMap((entry, index) => {
		const message = as_record(entry);
		const role = text_value(message.role);
		const text = text_value(message.text, text_value(message.content));
		if (!text || (role !== 'user' && role !== 'assistant')) return [];
		return [
			{
				id: text_value(message.id, `history-${index}`),
				kind: role,
				text
			} as ChatTimelineItem
		];
	});
}
