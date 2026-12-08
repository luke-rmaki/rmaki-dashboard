# src/lib/components/calendar

| File                          | Purpose                                                                                                                                                                                       |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CalendarView.svelte`         | Renders responsive read-only Calendar events, range navigation, freshness, and recovery states through extracted labels. See changes: `hermes-dashboard-mvp`, `extract-production-functions`. |
| `CalendarView.svelte.spec.ts` | Verifies all-day, timed, stale, empty, unavailable, navigation, and overflow behavior at phone and tablet widths. See change: `hermes-dashboard-mvp`.                                         |
| `event-day.ts`                | Formats all-day or timed Calendar event day through `event_day`. See change: `extract-production-functions`.                                                                                  |
| `event-time.ts`               | Formats all-day label or timed Calendar event start through `event_time`. See change: `extract-production-functions`.                                                                         |
| `fetched-label.ts`            | Formats Calendar freshness timestamp or missing fallback through `fetched_label`. See change: `extract-production-functions`.                                                                 |
| `labels.spec.ts`              | Verifies CalendarView event day, event time, and freshness label behavior. See change: `extract-production-functions`.                                                                        |
| `types.ts`                    | Defines browser-safe Calendar event presentation types. See change: `hermes-dashboard-mvp`.                                                                                                   |
