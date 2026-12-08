import { z } from 'zod';

const required_string = z.string().trim().min(1, 'is required');
const optional_string = z.string().trim().min(1).optional();

export const raw_env_schema = z.object({
	APP_ENV: z.enum(['development', 'test', 'production']).default('development'),
	DATABASE_URL: required_string,
	HERMES_GATEWAY_URL: required_string,
	HERMES_GATEWAY_TOKEN: required_string,
	GOOGLE_CLIENT_ID: required_string,
	GOOGLE_CLIENT_SECRET: required_string,
	GOOGLE_REFRESH_TOKEN: required_string,
	GOOGLE_CALENDAR_IDS: required_string,
	TWOS_MCP_COMMAND: optional_string,
	TWOS_MCP_ARGS_JSON: z.string().trim().default('[]'),
	TWOS_MCP_URL: optional_string,
	TWOS_MCP_AUTH_TOKEN: optional_string,
	VAPID_PUBLIC_KEY: required_string,
	VAPID_PRIVATE_KEY: required_string,
	VAPID_SUBJECT: required_string,
	APP_ALLOWED_HOSTS: required_string,
	APP_ALLOWED_ORIGINS: required_string,
	TRUSTED_PROXY_HOPS: z.coerce.number().int().min(0).max(3).default(0)
});

export type RawEnv = z.infer<typeof raw_env_schema>;
