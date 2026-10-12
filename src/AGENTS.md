# src

| Path                 | Purpose                                                                                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app.d.ts`           | Declares SvelteKit application types.                                                                                                                               |
| `app.html`           | Defines server-rendered HTML shell and global document metadata hooks.                                                                                              |
| `env.spec.ts`        | Verifies HTTP-only Twos configurations may omit mutually-exclusive stdio environment fields. See change: `hermes-dashboard-mvp`.                                    |
| `env.ts`             | Declares typed server environment variables for runtime, Hermes, Google, Twos, VAPID, and request boundaries. See change: `hermes-dashboard-mvp`.                   |
| `hooks.server.ts`    | Loads validated configuration, starts notification scheduling, owns request security, and emits correlated request diagnostics. See change: `hermes-dashboard-mvp`. |
| `lib/client/`        | Owns browser persistence and lifecycle retry infrastructure. See change: `hermes-dashboard-mvp`.                                                                    |
| `pwa-assets.spec.ts` | Verifies standalone manifest identity and exact standard, maskable, and Apple icon dimensions. See change: `hermes-dashboard-mvp`.                                  |
| `routes/health/`     | Provides minimal no-store health state for loopback/App Platform deployment validation. See change: `hermes-dashboard-mvp`.                                         |
| `service-worker.ts`  | Versions application-shell assets, excludes API caching, displays visible push notifications, and opens allowlisted routes. See change: `hermes-dashboard-mvp`.     |
