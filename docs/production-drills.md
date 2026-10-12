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

## Remaining runtime drills

- Provider outage: use a scheduler-disabled isolated harness or a controlled maintenance window; verify cached stale/unavailable Calendar and Twos responses without altering the production service.
- Queued Twos recovery: use a disposable confirmed-supported task in a dedicated test list, then verify offline queue persistence and visible confirmed/failed/conflict state on resume. Do not run against an ordinary personal task.
- Push failure: use an explicitly approved disposable subscription and verify invalid delivery becomes disabled without logging endpoint/key material.

These remain prerequisites for checking OpenSpec task 9.6. Device validation is separately tracked in [device-pwa-validation.md](device-pwa-validation.md).
