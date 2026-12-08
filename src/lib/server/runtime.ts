import * as private_env from '$app/env/private';
import { parse_server_config } from './config';

export const server_config = parse_server_config(private_env);
