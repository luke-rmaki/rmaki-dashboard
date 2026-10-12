# src/lib/server/twos

| File                           | Purpose                                                                                                                                                                      |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `adapter.spec.ts`              | Verifies Twos pagination, normalized fields, confirmed operations, timeout/rejection outcomes, bounds, and prohibited-operation absence. See change: `hermes-dashboard-mvp`. |
| `adapter.ts`                   | Provides bounded typed Twos reads and only contract-confirmed task/reminder mutations over MCP. See change: `hermes-dashboard-mvp`.                                          |
| `endpoint.spec.ts`             | Verifies bounded reads, deletion rejection, and non-synchronized conflict/unresolved/failed HTTP outcomes. See change: `hermes-dashboard-mvp`.                               |
| `endpoint.ts`                  | Validates Twos read/mutation requests and maps confirmed, conflict, unresolved, and retained failure states. See change: `hermes-dashboard-mvp`.                             |
| `mutation-coordinator.spec.ts` | Verifies pending admission, preflight conflict checks, timeout/rejection retention, receipts, and duplicate suppression. See change: `hermes-dashboard-mvp`.                 |
| `mutation-coordinator.ts`      | Reconciles Twos mutations, records visible immutable outcomes, and emits redacted queue-depth/conflict diagnostics. See change: `hermes-dashboard-mvp`.                      |
| `runtime.ts`                   | Wires server-only Twos MCP transport, adapter, repositories, coordinator, service, and diagnostics. See change: `hermes-dashboard-mvp`.                                      |
| `service.spec.ts`              | Verifies current Twos caching and labelled stale fallback. See change: `hermes-dashboard-mvp`.                                                                               |
| `service.ts`                   | Caches bounded Twos task reads, emits redacted freshness diagnostics, and delegates mutation reconciliation. See change: `hermes-dashboard-mvp`.                             |
| `tool.spec.ts`                 | Verifies bounded Hermes Twos reads, provenance, freshness, synchronization, confirmed mutations, and deletion/secret rejection. See change: `hermes-dashboard-mvp`.          |
| `tool.ts`                      | Defines strict Twos read/create/update/reminder tools over TwosService without deletion or secret fields. See change: `hermes-dashboard-mvp`.                                |
| `transport.ts`                 | Adapts configured stdio or Streamable HTTP MCP clients without exposing authentication. See change: `hermes-dashboard-mvp`.                                                  |
| `twos-contract.fixture.json`   | Pins Twos MCP scopes, pagination, normalized fields, supported/prohibited mutations, and weak conflict/idempotency semantics. See change: `hermes-dashboard-mvp`.            |
