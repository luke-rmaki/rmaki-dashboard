# src/routes/api

API routes remain same-origin, validate bounded inputs, and return generic public errors.

| Directory        | Purpose                                                                                                                                 |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `calendar/`      | Exposes bounded read-only Google Calendar ranges with explicit freshness. See change: `hermes-dashboard-mvp`.                           |
| `hermes/`        | Exposes server-mediated Hermes actions and SSE events without gateway credentials. See change: `hermes-dashboard-mvp`.                  |
| `notifications/` | Exposes same-origin public VAPID discovery and private per-device subscription state. See change: `hermes-dashboard-mvp`.               |
| `twos/`          | Exposes bounded task reads and contract-confirmed mutations with explicit synchronization outcomes. See change: `hermes-dashboard-mvp`. |
