import { server_config } from '../runtime';
import { create_database } from './connection';

export const database = create_database(server_config.database_url);
export const db = database.db;
