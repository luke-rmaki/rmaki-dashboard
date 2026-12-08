# src/lib/server/hermes/sse

| File                       | Purpose                                                                                                      |
| -------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `encoder.ts`               | Provides shared UTF-8 SSE encoder. See change: `extract-production-functions`.                               |
| `hermes-event-response.ts` | Exports `hermes_event_response` resumable no-store event stream. See change: `extract-production-functions`. |
| `serialize-event.ts`       | Exports `serialize_event` safe SSE frame serialization. See change: `extract-production-functions`.          |
| `types.ts`                 | Defines `HermesEventService` stream boundary. See change: `extract-production-functions`.                    |
