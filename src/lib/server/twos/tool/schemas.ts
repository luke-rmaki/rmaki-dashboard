import { z } from 'zod';

export const read_schema = z
	.object({
		limit: z.number().int().min(1).max(100).default(50),
		list_id: z.string().min(1).max(256).optional(),
		completed: z.boolean().optional()
	})
	.strict();
const mutation_id = z.string().min(1).max(128);
const thing_id = z.string().min(1).max(256);
const expected_updated = z.string().datetime({ offset: true });
export const create_schema = z
	.object({
		mutation_id,
		list_id: z.string().min(1).max(256),
		text: z.string().trim().min(1).max(2_000)
	})
	.strict();
export const update_schema = z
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
export const set_reminder_schema = z
	.object({
		mutation_id,
		thing_id,
		expected_updated,
		date: z.string().datetime({ offset: true })
	})
	.strict();
export const remove_reminder_schema = z
	.object({ mutation_id, thing_id, expected_updated })
	.strict();
