import { describe, expect, it } from 'vitest';
import { parse_server_config } from './config';

const valid_env = {
	APP_ENV: 'development',
	DATABASE_URL: 'local.db',
	HERMES_GATEWAY_URL: 'ws://127.0.0.1:19119/api/ws',
	HERMES_GATEWAY_TOKEN: 'hermes-secret',
	GOOGLE_CLIENT_ID: 'google-client-id',
	GOOGLE_CLIENT_SECRET: 'google-client-secret',
	GOOGLE_REFRESH_TOKEN: 'google-refresh-token',
	GOOGLE_CALENDAR_IDS: 'primary',
	TWOS_MCP_COMMAND: 'twos-mcp',
	TWOS_MCP_ARGS_JSON: '["serve"]',
	VAPID_PUBLIC_KEY: 'vapid-public',
	VAPID_PRIVATE_KEY: 'vapid-private',
	VAPID_SUBJECT: 'mailto:admin@example.test',
	APP_ALLOWED_HOSTS: 'localhost,127.0.0.1',
	APP_ALLOWED_ORIGINS: 'http://localhost:5173',
	TRUSTED_PROXY_HOPS: '0'
};

describe('parse_server_config', () => {
	it('normalizes a valid development configuration', () => {
		const config = parse_server_config(valid_env);

		expect(config.hermes.gateway_url).toBe('ws://127.0.0.1:19119/api/ws');
		expect(config.hermes.health_url).toBe('http://127.0.0.1:19119/api/health');
		expect(config.twos_mcp).toEqual({ type: 'stdio', command: 'twos-mcp', args: ['serve'] });
		expect(config.allowed_origins).toEqual(['http://localhost:5173']);
	});

	it('rejects a Hermes endpoint that is not loopback', () => {
		expect(() =>
			parse_server_config({ ...valid_env, HERMES_GATEWAY_URL: 'ws://100.118.120.78:9119/api/ws' })
		).toThrow(/HERMES_GATEWAY_URL.*loopback/);
	});

	it('requires exactly one Twos MCP transport', () => {
		expect(() =>
			parse_server_config({
				...valid_env,
				TWOS_MCP_URL: 'https://twos-mcp.example.test/mcp'
			})
		).toThrow(/exactly one/i);
	});

	it('rejects malformed Twos argument JSON without including secret values', () => {
		let error_message = '';
		try {
			parse_server_config({ ...valid_env, TWOS_MCP_ARGS_JSON: '{not-json' });
		} catch (error) {
			error_message = error instanceof Error ? error.message : String(error);
		}

		expect(error_message).toMatch(/TWOS_MCP_ARGS_JSON/);
		expect(error_message).not.toContain(valid_env.HERMES_GATEWAY_TOKEN);
		expect(error_message).not.toContain(valid_env.GOOGLE_CLIENT_SECRET);
	});

	it('reports missing required settings by name without leaking configured secrets', () => {
		const incomplete_env = { ...valid_env } as Record<string, string | undefined>;
		delete incomplete_env.GOOGLE_REFRESH_TOKEN;

		let error_message = '';
		try {
			parse_server_config(incomplete_env);
		} catch (error) {
			error_message = error instanceof Error ? error.message : String(error);
		}

		expect(error_message).toContain('GOOGLE_REFRESH_TOKEN');
		expect(error_message).not.toContain(valid_env.GOOGLE_CLIENT_SECRET);
		expect(error_message).not.toContain(valid_env.VAPID_PRIVATE_KEY);
	});
});
