# src/lib/components/twos

| File                      | Purpose                                                                                                                                                                              |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `freshness-label.ts`      | Formats Twos freshness timestamp or missing fallback through `freshness_label`. See change: `extract-production-functions`.                                                          |
| `labels.spec.ts`          | Verifies TwosView freshness and mutation-state label behavior. See change: `extract-production-functions`.                                                                           |
| `state-label.ts`          | Formats Twos mutation presentation through `state_label`. See change: `extract-production-functions`.                                                                                |
| `TwosView.svelte`         | Renders responsive Twos tasks, freshness, completion controls, and recovery states through extracted labels. See changes: `hermes-dashboard-mvp`, `extract-production-functions`.    |
| `TwosView.svelte.spec.ts` | Verifies completion, stale, pending, confirmed, conflict, offline failure, retry, unavailable, and overflow behavior at phone and tablet widths. See change: `hermes-dashboard-mvp`. |
| `types.ts`                | Defines browser-safe Twos task and mutation presentation types. See change: `hermes-dashboard-mvp`.                                                                                  |
