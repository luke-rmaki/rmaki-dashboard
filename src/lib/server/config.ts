import { z } from 'zod';

const required_string = z.string().trim().min(1, 'is required');
const optional_string = z.string().trim().min(1).optional();

const raw_env_schema = z.object({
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

type RawEnv = z.infer<typeof raw_env_schema>;

export type ServerConfig = {
	app_env: RawEnv['APP_ENV'];
	database_url: string;
	hermes: {
		gateway_url: string;
		health_url: string;
		token: string;
	};
	google: {
		client_id: string;
		client_secret: string;
		refresh_token: string;
		calendar_ids: string[];
	};
	twos_mcp:
		| { type: 'stdio'; command: string; args: string[] }
		| { type: 'http'; url: string; auth_token?: string };
	vapid: {
		public_key: string;
		private_key: string;
		subject: string;
	};
	allowed_hosts: string[];
	allowed_origins: string[];
	trusted_proxy_hops: number;
};

const loopback_hosts = new Set(['127.0.0.1', '::1', 'localhost']);

function parse_url(name: string, value: string, protocols: string[]): URL {
	let parsed_url: URL;
	try {
		parsed_url = new URL(value);
	} catch {
		throw new Error(`Invalid server configuration: ${name}: must be a valid URL`);
	}

	if (!protocols.includes(parsed_url.protocol)) {
		throw new Error(
			`Invalid server configuration: ${name}: protocol must be ${protocols.join(' or ')}`
		);
	}
	return parsed_url;
}

function parse_csv(name: string, value: string): string[] {
	const entries = value
		.split(',')
		.map((entry) => entry.trim())
		.filter(Boolean);
	if (entries.length === 0) {
		throw new Error(`Invalid server configuration: ${name}: must contain at least one value`);
	}
	return entries;
}

function parse_twos_args(value: string): string[] {
	let parsed_value: unknown;
	try {
		parsed_value = JSON.parse(value);
	} catch {
		throw new Error('Invalid server configuration: TWOS_MCP_ARGS_JSON: must be valid JSON');
	}
	if (!Array.isArray(parsed_value) || !parsed_value.every((entry) => typeof entry === 'string')) {
		throw new Error(
			'Invalid server configuration: TWOS_MCP_ARGS_JSON: must be an array of strings'
		);
	}
	return parsed_value;
}

function format_schema_error(error: z.ZodError): Error {
	const details = error.issues
		.map((issue) => `${issue.path.join('.') || 'environment'}: ${issue.message}`)
		.join('; ');
	return new Error(`Invalid server configuration: ${details}`);
}

export function parse_server_config(environment: Record<string, string | undefined>): ServerConfig {
	const parsed_result = raw_env_schema.safeParse(environment);
	if (!parsed_result.success) throw format_schema_error(parsed_result.error);
	const parsed_env = parsed_result.data;

	const gateway_url = parse_url('HERMES_GATEWAY_URL', parsed_env.HERMES_GATEWAY_URL, [
		'ws:',
		'wss:'
	]);
	if (!loopback_hosts.has(gateway_url.hostname)) {
		throw new Error(
			'Invalid server configuration: HERMES_GATEWAY_URL: Hermes must remain on a loopback host'
		);
	}
	if (gateway_url.pathname !== '/api/ws') {
		throw new Error('Invalid server configuration: HERMES_GATEWAY_URL: path must be /api/ws');
	}

	const has_twos_command = Boolean(parsed_env.TWOS_MCP_COMMAND);
	const has_twos_url = Boolean(parsed_env.TWOS_MCP_URL);
	if (has_twos_command === has_twos_url) {
		throw new Error(
			'Invalid server configuration: configure exactly one of TWOS_MCP_COMMAND or TWOS_MCP_URL'
		);
	}

	const allowed_hosts = parse_csv('APP_ALLOWED_HOSTS', parsed_env.APP_ALLOWED_HOSTS);
	if (allowed_hosts.some((host) => host.includes('/') || host.includes('://'))) {
		throw new Error(
			'Invalid server configuration: APP_ALLOWED_HOSTS: entries must be hostnames without a scheme or path'
		);
	}
	const allowed_origins = parse_csv('APP_ALLOWED_ORIGINS', parsed_env.APP_ALLOWED_ORIGINS);
	for (const origin of allowed_origins) {
		const parsed_origin = parse_url('APP_ALLOWED_ORIGINS', origin, ['http:', 'https:']);
		if (parsed_origin.origin !== origin) {
			throw new Error(
				'Invalid server configuration: APP_ALLOWED_ORIGINS: entries must be origins without paths'
			);
		}
	}

	const health_url = new URL(gateway_url);
	health_url.protocol = gateway_url.protocol === 'wss:' ? 'https:' : 'http:';
	health_url.pathname = '/api/health';
	health_url.search = '';
	health_url.hash = '';

	const calendar_ids = parse_csv('GOOGLE_CALENDAR_IDS', parsed_env.GOOGLE_CALENDAR_IDS);
	const twos_mcp: ServerConfig['twos_mcp'] = parsed_env.TWOS_MCP_COMMAND
		? {
				type: 'stdio',
				command: parsed_env.TWOS_MCP_COMMAND,
				args: parse_twos_args(parsed_env.TWOS_MCP_ARGS_JSON)
			}
		: {
				type: 'http',
				url: parse_url('TWOS_MCP_URL', parsed_env.TWOS_MCP_URL!, ['http:', 'https:']).toString(),
				auth_token: parsed_env.TWOS_MCP_AUTH_TOKEN
			};

	return {
		app_env: parsed_env.APP_ENV,
		database_url: parsed_env.DATABASE_URL,
		hermes: {
			gateway_url: gateway_url.toString(),
			health_url: health_url.toString(),
			token: parsed_env.HERMES_GATEWAY_TOKEN
		},
		google: {
			client_id: parsed_env.GOOGLE_CLIENT_ID,
			client_secret: parsed_env.GOOGLE_CLIENT_SECRET,
			refresh_token: parsed_env.GOOGLE_REFRESH_TOKEN,
			calendar_ids
		},
		twos_mcp,
		vapid: {
			public_key: parsed_env.VAPID_PUBLIC_KEY,
			private_key: parsed_env.VAPID_PRIVATE_KEY,
			subject: parsed_env.VAPID_SUBJECT
		},
		allowed_hosts,
		allowed_origins,
		trusted_proxy_hops: parsed_env.TRUSTED_PROXY_HOPS
	};
}

export function load_server_config(): ServerConfig {
	return parse_server_config(process.env);
}
