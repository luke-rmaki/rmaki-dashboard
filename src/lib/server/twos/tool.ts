import { z } from 'zod';
import type { TwosMutationOperation } from './mutation-coordinator';
import type { TwosTasksResult } from './service';

const read_schema = z
	.object({
		limit: z.number().int().min(1).max(100).default(50),
		list_id: z.string().min(1).max(256).optional(),
		completed: z.boolean().optional()
	})
	.strict();
const mutation_id = z.string().min(1).max(128);
const thing_id = z.string().min(1).max(256);
const expected_updated = z.string().datetime({ offset: true });
const create_schema = z
	.object({
		mutation_id,
		list_id: z.string().min(1).max(256),
		text: z.string().trim().min(1).max(2_000)
	})
	.strict();
const update_schema = z
	.object({
		mutation_id,
		thing_id,
		expected_updated,
		text: z.string().trim().min(1).max(2_000).optional(),
		completed: z.boolean().optional(),
		canceled: z.boolean().optional(),
		list_id: z.string().min(1).max(256).optional()
	})
	.strict()
	.refine((value) =>
		Object.keys(value).some((key) => !['mutation_id', 'thing_id', 'expected_updated'].includes(key))
	);
const set_reminder_schema = z
	.object({
		mutation_id,
		thing_id,
		expected_updated,
		date: z.string().datetime({ offset: true })
	})
	.strict();
const remove_reminder_schema = z.object({ mutation_id, thing_id, expected_updated }).strict();

const object_schema = (
	properties: Record<string, unknown>,
	required: string[]
): Record<string, unknown> => ({
	type: 'object',
	additionalProperties: false,
	properties,
	required
});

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

export type TwosToolService = {
	get_tasks(input: {
		limit: number;
		list_id?: string;
		completed?: boolean;
	}): Promise<TwosTasksResult>;
	apply_mutation(operation: TwosMutationOperation): Promise<{
		outcome: unknown;
		duplicate: boolean;
		response?: unknown;
	}>;
};

export async function execute_twos_tool(
	name: string,
	input: unknown,
	service: TwosToolService
): Promise<Record<string, unknown>> {
	if (name === 'twos.read_tasks') {
		const parsed = read_schema.safeParse(input);
		if (!parsed.success) throw new Error('Invalid Twos tool input');
		const result = await service.get_tasks(parsed.data);
		return {
			source: result.freshness.source,
			freshness: result.freshness,
			tasks: result.tasks.map((task) => ({ ...task, synchronization: 'confirmed' }))
		};
	}

	const operation = parse_mutation(name, input);
	const result = await service.apply_mutation(operation);
	return {
		source: 'twos',
		synchronization: {
			outcome: result.outcome,
			confirmed: result.outcome === 'confirmed',
			duplicate: result.duplicate
		}
	};
}

function parse_mutation(name: string, input: unknown): TwosMutationOperation {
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
