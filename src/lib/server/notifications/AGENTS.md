# src/lib/server/notifications

| File                   | Purpose                                                                                                                                                                                                   |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `endpoint.ts`          | Validates explicit-permission subscription operations and returns only public per-device state. See change: `hermes-dashboard-mvp`.                                                                       |
| `endpoint.spec.ts`     | Verifies permission gating, normalized subscription input, no private material in responses, and public VAPID discovery. See change: `hermes-dashboard-mvp`.                                              |
| `runtime.ts`           | Configures server-only VAPID delivery and SQLite-backed notification service. See change: `hermes-dashboard-mvp`.                                                                                         |
| `scheduler-runtime.ts` | Runs one non-overlapping minute scheduler under the app process and maps live Hermes events to push triggers. See change: `hermes-dashboard-mvp`.                                                         |
| `scheduler.spec.ts`    | Verifies time-bounded Calendar, due Twos, persistent failure, source isolation, and Hermes trigger selection. See change: `hermes-dashboard-mvp`.                                                         |
| `scheduler.ts`         | Selects bounded Calendar, locally confirmed Twos reminder, persistent sync-failure, and generic Hermes triggers; emits correlated scheduler outcomes. See change: `hermes-dashboard-mvp`.                 |
| `service.ts`           | Persists per-device preferences, emits category-safe payloads, deduplicates successful triggers, disables invalid subscriptions, and logs redacted delivery outcomes. See change: `hermes-dashboard-mvp`. |
| `service.spec.ts`      | Verifies subscription state, opt-out, minimal payloads, deduplication, invalid subscriptions, and delivery failure state. See change: `hermes-dashboard-mvp`.                                             |
