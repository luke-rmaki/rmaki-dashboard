import { object_schema } from './object-schema';

const string_property = { type: 'string' } as const;

export const twos_tools = [
	{
		name: 'twos.read_tasks',
		description:
			'Read up to 100 normalized Twos tasks with freshness and synchronization metadata.',
		input_schema: object_schema(
			{
				limit: { type: 'integer', minimum: 1, maximum: 100, default: 50 },
				list_id: string_property,
				completed: { type: 'boolean' }
			},
			[]
		)
	},
	{
		name: 'twos.create_task',
		description: 'Create one Twos todo in a resolved list.',
		input_schema: object_schema(
			{ mutation_id: string_property, list_id: string_property, text: string_property },
			['mutation_id', 'list_id', 'text']
		)
	},
	{
		name: 'twos.update_task',
		description: 'Update confirmed task fields after an updated-timestamp conflict check.',
		input_schema: object_schema(
			{
				mutation_id: string_property,
				thing_id: string_property,
				expected_updated: { type: 'string', format: 'date-time' },
				text: string_property,
				completed: { type: 'boolean' },
				canceled: { type: 'boolean' },
				list_id: string_property
			},
			['mutation_id', 'thing_id', 'expected_updated']
		)
	},
	{
		name: 'twos.set_reminder',
		description: 'Set one reminder on a Twos task after a conflict check.',
		input_schema: object_schema(
			{
				mutation_id: string_property,
				thing_id: string_property,
				expected_updated: { type: 'string', format: 'date-time' },
				date: { type: 'string', format: 'date-time' }
			},
			['mutation_id', 'thing_id', 'expected_updated', 'date']
		)
	},
	{
		name: 'twos.remove_reminder',
		description: 'Remove one reminder from a Twos task after a conflict check.',
		input_schema: object_schema(
			{
				mutation_id: string_property,
				thing_id: string_property,
				expected_updated: { type: 'string', format: 'date-time' }
			},
			['mutation_id', 'thing_id', 'expected_updated']
		)
	}
] as const;
