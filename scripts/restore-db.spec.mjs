import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import Database from 'better-sqlite3';

const project_root = new URL('..', import.meta.url).pathname;
const restore_script = join(project_root, 'scripts/restore-db.mjs');

function create_database(database_path, value) {
	const database = new Database(database_path);
	database.exec('CREATE TABLE records (value TEXT NOT NULL)');
	database.prepare('INSERT INTO records (value) VALUES (?)').run(value);
	database.close();
}

test('restore preserves existing SQLite WAL sidecars with the replaced database', async (t) => {
	const fixture_directory = mkdtempSync(join(tmpdir(), 'rmaki-restore-'));
	t.after(() =>
		execFileSync('/home/linuxbrew/.linuxbrew/bin/trash', [fixture_directory], { stdio: 'ignore' })
	);
	const backup_path = join(fixture_directory, 'backup.db');
	const target_path = join(fixture_directory, 'dashboard.sqlite');
	create_database(backup_path, 'backup');
	create_database(target_path, 'current');
	writeFileSync(`${target_path}-wal`, 'previous WAL sidecar');
	writeFileSync(`${target_path}-shm`, 'previous SHM sidecar');

	execFileSync(process.execPath, [restore_script, backup_path, target_path, '--replace'], {
		encoding: 'utf8'
	});

	const restored_database = new Database(target_path, { readonly: true });
	assert.equal(restored_database.prepare('SELECT value FROM records').get().value, 'backup');
	restored_database.close();

	const preserved_database = readdirSync(fixture_directory).find((entry) =>
		entry.endsWith('.pre-restore.db')
	);
	assert.ok(preserved_database);
	assert.equal(readdirSync(fixture_directory).includes(`${preserved_database}-wal`), true);
	assert.equal(readdirSync(fixture_directory).includes(`${preserved_database}-shm`), true);
});
