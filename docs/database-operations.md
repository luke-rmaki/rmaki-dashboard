# Database operations

Production SQLite lives at `/home/luke/.local/state/rmaki-dashboard/dashboard.sqlite` on `pi2`. Use generated Drizzle migrations and take a verified backup before every forward migration. Do not use `db:push` in production. Stop `rmaki-dashboard.service` before a restore; online backup is safe while the service is running.

## Backup before migration

Stop write-producing jobs or put the dashboard in maintenance mode, then run:

```sh
node scripts/backup-db.mjs \
  /home/luke/.local/state/rmaki-dashboard/dashboard.sqlite \
  /home/luke/.local/state/rmaki-dashboard/backups
```

The command uses SQLite's online backup API, runs `integrity_check` on source and backup, restricts the backup file to owner access, and prints the created path.

## Apply migration

```sh
node --env-file=/home/luke/.config/rmaki-dashboard/dashboard.env \
  /home/luke/.local/share/node-v24.16.0/lib/node_modules/corepack/dist/corepack.js \
  pnpm db:migrate
```

Running the command again must be a no-op.

## Restore

Stop the dashboard, scheduler, and Hermes data-tool host before restoring:

```sh
node scripts/restore-db.mjs \
  /home/luke/.local/state/rmaki-dashboard/backups/dashboard.sqlite.<timestamp>.backup.db \
  /home/luke/.local/state/rmaki-dashboard/dashboard.sqlite \
  --replace
```

The restore script validates the backup and renames the existing database and any `-wal`/`-shm` sidecars to timestamped `.pre-restore.db*` files instead of deleting them. Start services only after `integrity_check`, migration compatibility, ownership, and listener checks pass.

## Rollback rule

If the previous application artifact is compatible with the migrated schema, roll back only the artifact. If compatibility is uncertain, stop writes and restore the backup paired with that artifact. Do not assume a reversible down migration.
