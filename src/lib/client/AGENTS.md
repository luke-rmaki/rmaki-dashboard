# src/lib/client

| Path                          | Purpose                                                                                                                                  |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `integration-cache.spec.ts`   | Verifies normalized integration snapshots persist across IndexedDB close and reopen. See change: `hermes-dashboard-mvp`.                 |
| `integration-cache.ts`        | Persists normalized Calendar/Twos payloads outside Cache Storage for visibly stale offline fallback. See change: `hermes-dashboard-mvp`. |
| `notification-worker.spec.ts` | Verifies visible payload options and allowlisted notification navigation. See change: `hermes-dashboard-mvp`.                            |
| `notification-worker.ts`      | Validates minimal push payloads and allowlists notification-open routes. See change: `hermes-dashboard-mvp`.                             |
| `notifications.spec.ts`       | Verifies denied permission, explicit enable, subscription normalization, and category opt-out. See change: `hermes-dashboard-mvp`.       |
| `notifications.ts`            | Owns browser PushManager subscription lifecycle and stores only opaque server device IDs locally. See change: `hermes-dashboard-mvp`.    |
| `twos/`                       | Persists supported Twos mutations in IndexedDB and retries them on foreground lifecycle signals. See change: `hermes-dashboard-mvp`.     |
