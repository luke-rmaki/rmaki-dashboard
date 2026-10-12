import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	APP_ENV: { description: 'Runtime environment: development, test, or production.' },
	DATABASE_URL: { description: 'SQLite database path.' },
	HERMES_GATEWAY_URL: { description: 'Loopback or local-tunnel Hermes /api/ws URL.' },
	HERMES_GATEWAY_TOKEN: { description: 'Hermes dashboard session token.' },
	GOOGLE_CLIENT_ID: { description: 'Google OAuth client id.' },
	GOOGLE_CLIENT_SECRET: { description: 'Google OAuth client secret.' },
	GOOGLE_REFRESH_TOKEN: { description: 'Google OAuth refresh token.' },
	GOOGLE_CALENDAR_IDS: { description: 'Comma-separated Google Calendar ids.' },
	TWOS_MCP_COMMAND: {
		description: 'Twos MCP stdio command; mutually exclusive with URL.',
		schema: (value) => value || undefined
	},
	TWOS_MCP_ARGS_JSON: {
		description: 'JSON array of Twos MCP stdio arguments.',
		schema: (value) => value || undefined
	},
	TWOS_MCP_URL: {
		description: 'Twos MCP HTTP URL; mutually exclusive with command.',
		schema: (value) => value || undefined
	},
	TWOS_MCP_AUTH_TOKEN: {
		description: 'Optional Twos MCP HTTP bearer token.',
		schema: (value) => value || undefined
	},
	VAPID_PUBLIC_KEY: { description: 'Web Push VAPID public key.' },
	VAPID_PRIVATE_KEY: { description: 'Web Push VAPID private key.' },
	VAPID_SUBJECT: { description: 'Web Push VAPID contact subject.' },
	APP_ALLOWED_HOSTS: { description: 'Comma-separated accepted request hosts.' },
	APP_ALLOWED_ORIGINS: { description: 'Comma-separated accepted browser origins.' },
	TRUSTED_PROXY_HOPS: { description: 'Number of explicitly trusted reverse-proxy hops.' }
});
