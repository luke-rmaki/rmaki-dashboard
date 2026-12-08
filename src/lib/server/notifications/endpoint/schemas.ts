import { z } from 'zod';

export const preferences_schema = z
	.object({
		hermes: z.boolean(),
		calendar: z.boolean(),
		twos: z.boolean(),
		sync_failures: z.boolean()
	})
	.strict();

export const subscribe_schema = z
	.object({
		permission: z.literal('granted'),
		subscription: z
			.object({
				endpoint: z
					.string()
					.url()
					.max(4_096)
					.refine((value) => new URL(value).protocol === 'https:'),
				keys: z
					.object({
						p256dh: z.string().min(1).max(2_048),
						auth: z.string().min(1).max(2_048)
					})
					.strict()
			})
			.strict(),
		preferences: preferences_schema
	})
	.strict();

export const device_id_schema = z.string().uuid();
