# Production drill record

## Passed on 2026-10-12

| Drill                        | Evidence                                                                                                                                                                       | Outcome |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| Startup and listener scope   | `rmaki-dashboard.service` and `rmaki-hermes-serve.service` active; `ss` showed only `127.0.0.1:4173` and `127.0.0.1:9119`; Caddy owns the Tailscale HTTPS listener.            | Passed  |
| Backup and forward migration | Online SQLite backup completed with integrity checks; production `pnpm db:migrate` completed as a no-op.                                                                       | Passed  |
| Snapshot restore             | Production backup restored into an isolated drill database after backup integrity validation. The restore regression verifies replaced database WAL/SHM sidecars are retained. | Passed  |
| Hermes restart during a turn | Live tunnel test submitted a generated probe, restarted `rmaki-hermes-serve.service`, reconnected, and verified the prompt was not duplicated.                                 | Passed  |
| Previous-artifact rollback   | A copied release activated, returned healthy, then `release.sh rollback` restored the previous release and returned healthy.                                                   | Passed  |
| Calendar and Twos live reads | Production HTTPS APIs returned current bounded results.                                                                                                                        | Passed  |

## Passed on 2026-12-08

| Drill                | Scope and evidence                                                                                                                                                                                                                                                                                                           |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Provider outage      | Scheduler-free local harness ran Calendar and Twos adapters, services, and endpoints with fixture providers and isolated SQLite. Both returned current data before the simulated failure, stale snapshots on warm reads, and a sanitized 503 on cold reads. Browser component suites passed for recovery states.             |
| Queued Twos recovery | Chromium against `home.rmaki.tech`, with reads scoped to the dedicated drill list. A disposable completion showed Pending offline, survived closing the page, submitted once on reopening online, and reached confirmed in IndexedDB. Twos verified completion; the dashboard's open-task list was empty afterward.          |
| Push failure         | Scheduler-free local harness sent real Web Push HTTPS to a loopback test recipient that returned 410. The disposable subscription was disabled with `subscription_invalid` and skipped on a subsequent trigger. Captured diagnostics contained no endpoint, subscription keys, VAPID private key, or upstream response body. |

No production service was restarted or provider connectivity changed. The Twos drill verified reopening after connectivity returned; it did not establish that an offline cold launch renders the task list. Installed-device validation is tracked separately in [device-pwa-validation.md](device-pwa-validation.md).
