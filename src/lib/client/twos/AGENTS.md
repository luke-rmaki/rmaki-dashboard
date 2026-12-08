# src/lib/client/twos

| File                          | Purpose                                                                                                                                                            |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `offline-flow.svelte.spec.ts` | Verifies native browser IndexedDB work survives reopen, remains visible offline, synchronizes on reconnect, and retains input. See change: `hermes-dashboard-mvp`. |
| `queue.spec.ts`               | Verifies IndexedDB persistence, ordering, stable IDs, duplicate retries, conflicts, and retained rejected input. See change: `hermes-dashboard-mvp`.               |
| `queue.ts`                    | Persists immutable Twos mutation envelopes and visible synchronization states in IndexedDB. See change: `hermes-dashboard-mvp`.                                    |
| `retry-coordinator.spec.ts`   | Verifies initial, online, and foreground retries without requiring Background Sync and retains conflicts. See change: `hermes-dashboard-mvp`.                      |
| `retry-coordinator.ts`        | Retries pending Twos mutations on load, online, pageshow, and visibility resume with optional Background Sync registration. See change: `hermes-dashboard-mvp`.    |
| `send-mutation.spec.ts`       | Verifies Twos mutation request shape, outcomes, unavailable response, and invalid response behavior. See change: `extract-production-functions`.                   |
| `send-mutation.ts`            | Posts queued Twos mutation transport and validates response outcome through `send_mutation`. See change: `extract-production-functions`.                           |
