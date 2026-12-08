# src/lib/server/twos/tool

| File                   | Purpose                                                                                                           |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `execute-twos-tool.ts` | Exports `execute_twos_tool` bounded read and mutation execution. See change: `extract-production-functions`.      |
| `object-schema.ts`     | Exports function declaration `object_schema` for strict tool schemas. See change: `extract-production-functions`. |
| `parse-mutation.ts`    | Exports `parse_mutation` validated tool-operation conversion. See change: `extract-production-functions`.         |
| `schemas.ts`           | Defines strict Twos tool input schemas. See change: `extract-production-functions`.                               |
| `twos-tools.ts`        | Defines public Twos tool descriptors. See change: `extract-production-functions`.                                 |
| `types.ts`             | Defines `TwosToolService` least-privilege boundary. See change: `extract-production-functions`.                   |
