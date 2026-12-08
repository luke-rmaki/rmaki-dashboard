import { format_schema_error } from './format-schema-error';
import { parse_csv } from './parse-csv';
import { parse_twos_args } from './parse-twos-args';
import { parse_url } from './parse-url';
import { raw_env_schema } from './schema';
import type { ServerConfig } from './types';

const loopback_hosts = new Set(['127.0.0.1', '::1', 'localhost']);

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
