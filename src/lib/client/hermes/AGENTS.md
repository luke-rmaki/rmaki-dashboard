# src/lib/client/hermes

| File                             | Purpose                                                                                                                                                        |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `applies-to-selected-session.ts` | Matches unscoped gateway payloads or payloads for explicit selected session through `applies_to_selected_session`. See change: `extract-production-functions`. |
| `as-record.ts`                   | Normalizes unknown values to `JsonRecord` through `as_record`. See change: `extract-production-functions`.                                                     |
| `helpers.spec.ts`                | Verifies root chat parsing, API, normalization, collection, session filtering, and request-option helper behavior. See change: `extract-production-functions`. |
| `hermes-action.ts`               | Posts same-origin Hermes actions and surfaces normalized action errors through `hermes_action`. See change: `extract-production-functions`.                    |
| `normalize-history.ts`           | Converts Hermes history payloads to supported chat timeline messages through `normalize_history`. See change: `extract-production-functions`.                  |
| `normalize-sessions.ts`          | Converts Hermes session payloads to browser session summaries through `normalize_sessions`. See change: `extract-production-functions`.                        |
| `replace-or-append.ts`           | Returns timeline with matching item replaced or new item appended through pure `replace_or_append`. See change: `extract-production-functions`.                |
| `request-options.ts`             | Normalizes gateway request choices and approval or clarification defaults through `request_options`. See change: `extract-production-functions`.               |
| `text-value.ts`                  | Returns string values or explicit fallback through `text_value`. See change: `extract-production-functions`.                                                   |
