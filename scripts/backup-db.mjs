#!/usr/bin/env node
import Database from 'better-sqlite3';
import { chmodSync, mkdirSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

const [database_arg, backup_directory_arg] = process.argv.slice(2);
if (!database_arg || !backup_directory_arg) {
	console.error('Usage: scripts/backup-db.mjs <database.db> <backup-directory>');
	process.exit(64);
}

const database_path = resolve(database_arg);
const backup_directory = resolve(backup_directory_arg);
const timestamp = new Date().toISOString().replaceAll(':', '-');
const backup_path = join(backup_directory, `${basename(database_path)}.${timestamp}.backup.db`);

mkdirSync(backup_directory, { recursive: true, mode: 0o700 });
const database = new Database(database_path, { readonly: true, fileMustExist: true });
try {
	const integrity_result = database.pragma('integrity_check', { simple: true });
	if (integrity_result !== 'ok') throw new Error('Source database failed integrity_check');
	await database.backup(backup_path);
	chmodSync(backup_path, 0o600);
} finally {
	database.close();
}

const backup_database = new Database(backup_path, { readonly: true, fileMustExist: true });
try {
	const integrity_result = backup_database.pragma('integrity_check', { simple: true });
	if (integrity_result !== 'ok') throw new Error('Backup database failed integrity_check');
} finally {
	backup_database.close();
}

console.log(backup_path);
