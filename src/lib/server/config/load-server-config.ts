import { parse_server_config } from './parse-server-config';
import type { ServerConfig } from './types';

export function load_server_config(): ServerConfig {
	return parse_server_config(process.env);
}
