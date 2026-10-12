# src/lib/server

| Path                  | Purpose                                                                                                                                                                      |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `calendar/`           | Reads and caches bounded Google Calendar ranges with explicit freshness and no mutation surface. See change: `hermes-dashboard-mvp`.                                         |
| `config.spec.ts`      | Verifies normalized server configuration, loopback Hermes boundary, exclusive Twos transport, and secret-safe failures. See change: `hermes-dashboard-mvp`.                  |
| `config.ts`           | Parses and validates runtime, Hermes, Google, Twos, VAPID, origin, host, and proxy settings into snake_case server config. See change: `hermes-dashboard-mvp`.               |
| `db/`                 | Defines limited SQLite schema, migration connection, and integration/operation repositories. See change: `hermes-dashboard-mvp`.                                             |
| `diagnostics.spec.ts` | Proves diagnostics use correlation IDs and allowlisted fields that exclude sensitive values. See change: `hermes-dashboard-mvp`.                                             |
| `diagnostics.ts`      | Emits structured correlation diagnostics with per-event field allowlists. See change: `hermes-dashboard-mvp`.                                                                |
| `hermes/`             | Adapts Hermes Gateway sessions, controls, interactive requests, recovery, browser transport, and redacted connection/replay diagnostics. See change: `hermes-dashboard-mvp`. |
| `notifications/`      | Manages VAPID subscription lifecycle, safe category payloads, delivery state, and trigger deduplication. See change: `hermes-dashboard-mvp`.                                 |
| `runtime.ts`          | Loads validated server configuration once so startup fails before serving with missing or malformed settings. See change: `hermes-dashboard-mvp`.                            |
| `security.spec.ts`    | Exercises hostile host/origin, oversized/malformed body, hardening header, and secret-redaction cases. See change: `hermes-dashboard-mvp`.                                   |
| `security.ts`         | Enforces host/origin boundaries, bounded schema-validated JSON, response hardening, timeout, redaction, and generic errors. See change: `hermes-dashboard-mvp`.              |
| `tools/`              | Registers least-privilege Calendar/Twos domain tools with bounded schemas and safe errors. See change: `hermes-dashboard-mvp`.                                               |
| `twos/`               | Pins verified Twos API contract fixtures for bounded supported integration work. See change: `hermes-dashboard-mvp`.                                                         |
