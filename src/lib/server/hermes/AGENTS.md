# src/lib/server/hermes

| File                            | Purpose                                                                                                                                                                   |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `actions.spec.ts`               | Verifies bounded Hermes action dispatch rejects unknown and oversized requests before transport access. See change: `hermes-dashboard-mvp`.                               |
| `actions.ts`                    | Validates and dispatches same-origin Hermes action envelopes with generic conflict/unavailable errors. See change: `hermes-dashboard-mvp`.                                |
| `bridge.spec.ts`                | Pins JSON-RPC method mapping and stable identifier/input validation across session controls. See change: `hermes-dashboard-mvp`.                                          |
| `bridge.ts`                     | Maps typed dashboard session, prompt, command, request, and subagent controls onto verified Hermes methods. See change: `hermes-dashboard-mvp`.                           |
| `event-broker.spec.ts`          | Verifies browser cursor replay, multi-tab fanout, and disconnect cleanup. See change: `hermes-dashboard-mvp`.                                                             |
| `event-broker.ts`               | Assigns local SSE sequence IDs, retains a bounded replay buffer, and fans events to browser subscribers. See change: `hermes-dashboard-mvp`.                              |
| `gateway-contract.fixture.json` | Pins probed Hermes `0.21.5` health, WebSocket capability, required methods/events, and server requests for contract tests. See change: `hermes-dashboard-mvp`.            |
| `gateway-contract.spec.ts`      | Guards fixture coverage for required methods, events, server requests, endpoint, and protocol. See change: `hermes-dashboard-mvp`.                                        |
| `gateway.live.spec.ts`          | Optionally verifies the checked-in client through a real SSH-forwarded Hermes instance. See change: `hermes-dashboard-mvp`.                                               |
| `gateway.spec.ts`               | Verifies handshake, capability gate, events, server requests, malformed frames, secret-safe errors, and reconnect. See change: `hermes-dashboard-mvp`.                    |
| `gateway.ts`                    | Implements bounded authenticated Hermes JSON-RPC WebSocket transport, capability checks, correlation, server requests, and reconnect. See change: `hermes-dashboard-mvp`. |
| `service.ts`                    | Composes Gateway, session coordinator, bridge, and browser broker; emits redacted connection/replay diagnostics. See change: `hermes-dashboard-mvp`.                      |
| `session-coordinator.spec.ts`   | Verifies active-run exclusion, ambiguous-disconnect blocking, replay/history recovery, and deduplication. See change: `hermes-dashboard-mvp`.                             |
| `session-coordinator.ts`        | Tracks active/uncertain sessions, replay cursors, gaps, epoch resync, and exactly-once event delivery. See change: `hermes-dashboard-mvp`.                                |
| `sse.spec.ts`                   | Verifies Last-Event-ID replay, approval event delivery, invalid cursors, and client cancellation cleanup. See change: `hermes-dashboard-mvp`.                             |
| `sse.ts`                        | Streams brokered Hermes events over resumable no-store SSE with heartbeats and cleanup. See change: `hermes-dashboard-mvp`.                                               |
