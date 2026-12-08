import { z } from 'zod';

const mutation_id = z.string().min(1).max(128);
const thing_id = z.string().min(1).max(256);
const update_payload = z
	.object({
		text: z.string().trim().min(1).max(2_000).optional(),
		completed: z.boolean().optional(),
		canceled: z.boolean().optional(),
		list_id: z.string().min(1).max(256).optional()
	})
	.strict()
	.refine((value) => Object.keys(value).length > 0);

export const mutation_schema = z.discriminatedUnion('operation', [
	z
		.object({
			id: mutation_id,
			operation: z.literal('create_task'),
			list_id: z.string().min(1).max(256),
			payload: z.object({ text: z.string().trim().min(1).max(2_000) }).strict()
		})
		.strict(),
	z
		.object({
			id: mutation_id,
			operation: z.literal('update_task'),
			thing_id,
			list_id: z.string().min(1).max(256).optional(),
			expected_updated: z.string().datetime({ offset: true }),
			payload: update_payload
		})
		.strict(),
	z
		.object({
			id: mutation_id,
			operation: z.literal('set_reminder'),
			thing_id,
			expected_updated: z.string().datetime({ offset: true }),
			payload: z.object({ date: z.string().datetime({ offset: true }) }).strict()
		})
		.strict(),
	z
		.object({
			id: mutation_id,
			operation: z.literal('remove_reminder'),
			thing_id,
			expected_updated: z.string().datetime({ offset: true }),
			payload: z.object({}).strict()
		})
		.strict()
]);

export const query_schema = z.object({
	limit: z.coerce.number().int().min(1).max(200).default(50),
	list_id: z.string().min(1).max(256).optional(),
	completed: z
		.enum(['true', 'false'])
		.transform((value) => value === 'true')
		.optional()
});
