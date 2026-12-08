# src/lib/client/calendar

| File              | Purpose                                                                                                                               |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `helpers.spec.ts` | Verifies Calendar local-day, exclusive range-end, and inclusive range-label behavior. See change: `extract-production-functions`.     |
| `range-end.ts`    | Produces seven-day exclusive Calendar range end from explicit start through `range_end`. See change: `extract-production-functions`.  |
| `range-label.ts`  | Formats explicit Calendar range dates with inclusive displayed end through `range_label`. See change: `extract-production-functions`. |
| `start-of-day.ts` | Clones date into reactive local midnight through `start_of_day`. See change: `extract-production-functions`.                          |
