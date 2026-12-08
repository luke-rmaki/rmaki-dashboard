# src/routes

| Path             | Purpose                                                                                                                                                                                                     |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `+layout.svelte` | Loads global tokens plus manifest, theme, SVG favicon, Apple icon, and standalone mobile metadata. See change: `hermes-dashboard-mvp`.                                                                      |
| `+page.svelte`   | Connects chat dashboard to extracted Hermes client helpers and retains session, prompt, request, gateway, lifecycle, and SSE handlers. See changes: `hermes-dashboard-mvp`, `extract-production-functions`. |
| `calendar/`      | Loads bounded read-only Calendar ranges into responsive freshness-aware presentation. See change: `hermes-dashboard-mvp`.                                                                                   |
| `health/`        | Exposes minimal no-store deployment health state without integration or secret data. See change: `hermes-dashboard-mvp`.                                                                                    |
| `settings/`      | Presents integration access summaries and device notification state in shared navigation. See change: `hermes-dashboard-mvp`.                                                                               |
| `twos/`          | Loads Twos tasks and drives visible completion synchronization and in-session recovery. See change: `hermes-dashboard-mvp`.                                                                                 |
