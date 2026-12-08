import type { RawEnv } from './schema';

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
