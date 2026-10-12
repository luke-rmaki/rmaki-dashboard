# src/routes

| Path             | Purpose                                                                                                                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `+layout.svelte` | Loads global tokens plus manifest, theme, SVG favicon, Apple icon, and standalone mobile metadata. See change: `hermes-dashboard-mvp`.                  |
| `+page.svelte`   | Connects the responsive chat dashboard to same-origin Hermes actions and resumable SSE without browser credentials. See change: `hermes-dashboard-mvp`. |
| `calendar/`      | Loads bounded read-only Calendar ranges into responsive freshness-aware presentation. See change: `hermes-dashboard-mvp`.                               |
| `health/`        | Exposes minimal no-store deployment health state without integration or secret data. See change: `hermes-dashboard-mvp`.                                |
| `settings/`      | Presents integration access summaries and device notification state in shared navigation. See change: `hermes-dashboard-mvp`.                           |
| `twos/`          | Loads Twos tasks and drives visible completion synchronization and in-session recovery. See change: `hermes-dashboard-mvp`.                             |
