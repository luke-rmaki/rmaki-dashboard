#!/usr/bin/env node
import Database from 'better-sqlite3';
import { chmodSync, copyFileSync, existsSync, renameSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';

const [backup_arg, target_arg, replace_flag] = process.argv.slice(2);
if (!backup_arg || !target_arg) {
	console.error('Usage: scripts/restore-db.mjs <backup.db> <target.db> [--replace]');
	process.exit(64);
}

const backup_path = resolve(backup_arg);
const target_path = resolve(target_arg);
const timestamp = new Date().toISOString().replaceAll(':', '-');
const temporary_path = join(
	dirname(target_path),
	`.${basename(target_path)}.${timestamp}.restore.tmp`
);
const sidecar_suffixes = ['-wal', '-shm'];

function sidecar_paths(database_path) {
	return sidecar_suffixes.map((suffix) => `${database_path}${suffix}`);
}

if (!existsSync(backup_path)) throw new Error(`Backup does not exist: ${backup_path}`);
if (existsSync(target_path) && replace_flag !== '--replace') {
	throw new Error('Target exists; stop the service and pass --replace to preserve then replace it');
}
if (!existsSync(target_path) && sidecar_paths(target_path).some((path) => existsSync(path))) {
	throw new Error('Target SQLite sidecars exist without a database; investigate before restoring');
}

const backup_database = new Database(backup_path, { readonly: true, fileMustExist: true });
try {
	const integrity_result = backup_database.pragma('integrity_check', { simple: true });
	if (integrity_result !== 'ok') throw new Error('Backup database failed integrity_check');
} finally {
	backup_database.close();
}

copyFileSync(backup_path, temporary_path);
chmodSync(temporary_path, 0o600);

if (existsSync(target_path)) {
	const preserved_path = join(
		dirname(target_path),
		`${basename(target_path)}.${timestamp}.pre-restore.db`
	);
	renameSync(target_path, preserved_path);
	for (const sidecar_path of sidecar_paths(target_path)) {
		if (existsSync(sidecar_path))
			renameSync(sidecar_path, `${preserved_path}${sidecar_path.slice(target_path.length)}`);
	}
	console.error(`Preserved current database and SQLite sidecars at ${preserved_path}`);
}
renameSync(temporary_path, target_path);
console.log(target_path);
