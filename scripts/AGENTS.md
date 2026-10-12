# scripts

| File                        | Purpose                                                                                                                                                            |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `backup-db.mjs`             | Creates owner-only SQLite online backups after source and backup integrity checks. See change: `hermes-dashboard-mvp`.                                             |
| `check-css-tokens.mjs`      | Scans authored CSS and Svelte style blocks for raw colors, fixed units, and line heights outside centralized tokens. See change: `hermes-dashboard-mvp`.           |
| `check-css-tokens.spec.mjs` | Proves token checker accepts agreed exemptions and rejects deliberate raw color/size fixtures. See change: `hermes-dashboard-mvp`.                                 |
| `dashboard-tool-host.sh`    | Loads protected deployment environment and execs the packaged stdio MCP tool host without a listener. See change: `hermes-dashboard-mvp`.                          |
| `hermes-tunnel.sh`          | Opens and checks laptop-to-`pi2` SSH local forwarding for loopback-only Hermes Gateway development. See change: `hermes-dashboard-mvp`.                            |
| `pwa-offline-test.mjs`      | Drives built app offline in Chromium and verifies shell navigation, stale normalized data, and zero API Cache Storage entries. See change: `hermes-dashboard-mvp`. |
| `restore-db.mjs`            | Restores an integrity-checked SQLite backup; preserves replaced database and WAL/SHM sidecars as timestamped files. See change: `hermes-dashboard-mvp`.            |
| `restore-db.spec.mjs`       | Proves restore preserves replaced SQLite WAL/SHM sidecars with the prior database. See change: `hermes-dashboard-mvp`.                                             |
