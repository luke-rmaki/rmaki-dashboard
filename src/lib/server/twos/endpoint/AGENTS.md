# src/lib/server/twos/endpoint

| File                      | Purpose                                                                                                 |
| ------------------------- | ------------------------------------------------------------------------------------------------------- |
| `get-tasks-response.ts`   | Exports `get_tasks_response` bounded Twos read response. See change: `extract-production-functions`.    |
| `invalid-twos-request.ts` | Exports `invalid_twos_request` stable input error response. See change: `extract-production-functions`. |
| `schemas.ts`              | Defines strict Twos endpoint query and mutation schemas. See change: `extract-production-functions`.    |
| `twos-response.ts`        | Exports `twos_response` read and mutation method dispatch. See change: `extract-production-functions`.  |
| `types.ts`                | Defines `TwosEndpointService` least-privilege boundary. See change: `extract-production-functions`.     |
