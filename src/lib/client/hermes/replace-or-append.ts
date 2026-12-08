import type { ChatTimelineItem } from '../../components/chat/types';

export function replace_or_append(
	timeline: ChatTimelineItem[],
	item: ChatTimelineItem
): ChatTimelineItem[] {
	const existing_index = timeline.findIndex((existing_item) => existing_item.id === item.id);
	if (existing_index === -1) return [...timeline, item];
	return timeline.map((existing_item, index) => (index === existing_index ? item : existing_item));
}
