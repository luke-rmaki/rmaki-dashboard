# src/lib/server/hermes/actions

| File                        | Purpose                                                                                                    |
| --------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `execute-action.ts`         | Exports `execute_action` validated Hermes action dispatch. See change: `extract-production-functions`.     |
| `hermes-action-response.ts` | Exports `hermes_action_response` bounded action HTTP response. See change: `extract-production-functions`. |
| `schema.ts`                 | Defines Hermes action discriminated union and `HermesAction`. See change: `extract-production-functions`.  |
| `types.ts`                  | Defines `HermesActionService` least-privilege boundary. See change: `extract-production-functions`.        |
