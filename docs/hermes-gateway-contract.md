# Hermes Gateway contract

Validated against Hermes Agent `0.21.5+8494.g53fefae` on `pi2` on 2026-10-08.

## Runtime boundary

- Production command: `hermes serve --host 127.0.0.1 --port 9119 --skip-build`
- Health endpoint: `GET http://127.0.0.1:9119/api/health`
- JSON-RPC endpoint: `ws://127.0.0.1:9119/api/ws`
- WebSocket protocol advertisement: `Sec-WebSocket-Protocol: hermes-gateway-v1`
- Loopback compatibility note: Hermes `0.21.5` accepts that advertised protocol but does not echo it in the upgrade response, so the Node client sends the header without requiring negotiated reflection. Gated ticket mode does reflect the stable protocol.
- Loopback authentication: `?token=<HERMES_DASHBOARD_SESSION_TOKEN>`
- Development access: SSH local forward over Tailscale; Hermes remains bound to `127.0.0.1` on `pi2`.

The validation probe started `hermes serve` with a temporary known session token, connected from loopback, observed `gateway.ready`, called `gateway.capabilities`, and stopped the temporary server. Listener inspection showed only `127.0.0.1:9119`.

## Observed probe result

- Health version: `0.21.5`
- Display version: `0.21.5+8494`
- Commit: `53fefae5d74312a534063e1b1ef932c0cf98e1e9`
- Authentication required for loopback host: `false`; the WebSocket still requires the loopback session token.
- Initial event: `gateway.ready`
- Replay epoch: present
- `gateway.capabilities.per_session_exclusive_submit`: `true`

The checked-in fixture at `src/lib/server/hermes/gateway-contract.fixture.json` contains the machine-readable subset used by contract tests.

## Required methods

The installed protocol registry and programmatic-integration documentation expose the methods required by this dashboard:

- Capability and liveness: `gateway.capabilities`, `gateway.ping`, `ping`, `client.capabilities`
- Sessions: `session.create`, `session.list`, `session.resume`, `session.activate`, `session.close`, `session.history`, `session.status`, `session.interrupt`, `session.steer`, `session.title`, `session.usage`
- Replay and recovery: `session.events.since`, with `open_requests` and `inflight` returned by resume/activation paths
- Prompts: `prompt.submit`, `prompt.background`
- Commands and skills: `commands.catalog`, `command.resolve`, `command.dispatch`
- Delegation: `delegation.status`, `subagent.list`, `subagent.interrupt`, `subagent.steer`, `spawn_tree.list`, `spawn_tree.load`, `spawn_tree.save`
- Interactive requests: `request.answer`, `clarify.lock`, `approval.pending`, `approval.received`, `approval.respond`

## Required events and server requests

The dashboard must normalize `gateway.ready`, `message.delta`, `message.complete`, tool lifecycle events, session lifecycle events, subagent lifecycle events, `request.opened`, and `request.cancel`.

After `gateway.ready`, the client must call `client.capabilities` with `server_requests: true`. It must answer supported server-to-client JSON-RPC requests using the original request ID. The required MVP request surfaces are approval and clarification; unsupported request methods must receive JSON-RPC `-32601` so Hermes fails fast.

## Recovery constraints

- Resuming or activating a live session adds an event subscriber rather than replacing existing subscribers.
- `session.events.since` is the replay mechanism and carries still-open requests.
- Resume/activate results carry in-flight turn state where available.
- The gateway does not promise durable prompt admission across a server-owner restart.
- The dashboard must never blindly resend a prompt after an ambiguous disconnect; it must reconcile history/in-flight state or show an unresolved state.

## Version policy

The production service must compare `/api/health` and `gateway.ready` behavior with the fixture at startup. A version mismatch is allowed only when the required method/event contract still passes. Missing required capabilities disable the affected UI and produce a visible compatibility error rather than invoking an unverified fallback.
