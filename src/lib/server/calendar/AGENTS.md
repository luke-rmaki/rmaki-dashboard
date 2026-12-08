# src/lib/server/calendar

| File               | Purpose                                                                                                                                                               |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `adapter.ts`       | Reads bounded paginated Google Calendar ranges, normalizes all-day/timed events, and exposes no mutation operations. See change: `hermes-dashboard-mvp`.              |
| `adapter.spec.ts`  | Verifies Calendar pagination, normalization, sorting, bounds, credential redaction, timeout, and read-only contract. See change: `hermes-dashboard-mvp`.              |
| `endpoint.ts`      | Validates Calendar query ranges and returns generic freshness-aware HTTP responses. See change: `hermes-dashboard-mvp`.                                               |
| `endpoint.spec.ts` | Verifies Calendar endpoint range validation, no-store responses, freshness, and credential-safe failures. See change: `hermes-dashboard-mvp`.                         |
| `runtime.ts`       | Wires server-only Google OAuth credentials, Calendar adapter, snapshot repository, and redacted diagnostics. See change: `hermes-dashboard-mvp`.                      |
| `service.ts`       | Caches current Calendar events, serves labelled stale snapshots after upstream failure, and emits redacted freshness diagnostics. See change: `hermes-dashboard-mvp`. |
| `service.spec.ts`  | Verifies current caching, stale fallback, and visible no-cache failure. See change: `hermes-dashboard-mvp`.                                                           |
| `tool.spec.ts`     | Verifies bounded typed Hermes Calendar reads, provenance, freshness, strict limits, and mutation rejection. See change: `hermes-dashboard-mvp`.                       |
| `tool.ts`          | Defines strict read-only `calendar.read_events` tool over CalendarService with 31-day and 100-result bounds. See change: `hermes-dashboard-mvp`.                      |
