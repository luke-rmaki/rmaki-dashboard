import type { TwosMutationOperation } from '../mutation-coordinator';
import {
	create_schema,
	remove_reminder_schema,
	set_reminder_schema,
	update_schema
} from './schemas';

export function parse_mutation(name: string, input: unknown): TwosMutationOperation {
	if (name === 'twos.create_task') {
		const parsed = create_schema.safeParse(input);
		if (!parsed.success) throw new Error('Invalid Twos tool input');
		return {
			id: parsed.data.mutation_id,
			operation: 'create_task',
			list_id: parsed.data.list_id,
			payload: { text: parsed.data.text }
		};
	}
	if (name === 'twos.update_task') {
		const parsed = update_schema.safeParse(input);
		if (!parsed.success) throw new Error('Invalid Twos tool input');
		const {
			mutation_id: id,
			thing_id: task_id,
			expected_updated: updated,
			...payload
		} = parsed.data;
		return {
			id,
			operation: 'update_task',
			thing_id: task_id,
			expected_updated: updated,
			payload
		};
	}
	if (name === 'twos.set_reminder') {
		const parsed = set_reminder_schema.safeParse(input);
		if (!parsed.success) throw new Error('Invalid Twos tool input');
		return {
			id: parsed.data.mutation_id,
			operation: 'set_reminder',
			thing_id: parsed.data.thing_id,
			expected_updated: parsed.data.expected_updated,
			payload: { date: parsed.data.date }
		};
	}
	if (name === 'twos.remove_reminder') {
		const parsed = remove_reminder_schema.safeParse(input);
		if (!parsed.success) throw new Error('Invalid Twos tool input');
		return {
			id: parsed.data.mutation_id,
			operation: 'remove_reminder',
			thing_id: parsed.data.thing_id,
			expected_updated: parsed.data.expected_updated,
			payload: {}
		};
	}
	throw new Error('Unsupported Twos tool');
}
