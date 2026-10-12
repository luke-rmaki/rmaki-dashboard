## 1. External Contracts and Development Topology

- [x] 1.1 Record the Hermes version installed on `pi2` and verify TUI Gateway capability discovery, session/history methods, command dispatch, event replay, open requests, in-flight recovery, approvals, and delegation controls; verify a read-only probe and checked-in contract fixture agree.
- [x] 1.2 Create and document an SSH local-port-forward workflow carried over Tailscale from the development laptop to the Hermes loopback listener on `pi2`; verify a health check reaches Hermes while listener inspection confirms the Gateway is not directly exposed on the tailnet.
- [x] 1.3 Verify the available Twos API authentication, identifiers, pagination, read fields, create/update/complete/cancel operations, conflict behavior, and idempotency support; verify a redacted contract fixture and explicit supported-operation matrix are documented.
- [x] 1.4 Add only the dependencies needed for Hermes WebSocket/JSON-RPC, validation, SQLite runtime, typed Hermes data tools, IndexedDB helpers, and Web Push; verify `pnpm install --frozen-lockfile`, `pnpm check`, and baseline tests pass.
- [x] 1.5 Define and validate separate development and production environment settings for SQLite, Hermes, Google, Twos, VAPID, allowed origin/host, proxy trust, and `pi2` deployment; verify missing or malformed required values fail startup without printing secrets.
- [x] 1.6 Invoke `security-hardening` and implement expected-host, same-origin/CSRF, payload-size, schema-validation, timeout, and secret-redaction utilities; verify endpoint tests reject foreign origins, untrusted hosts, oversized input, and secret-bearing diagnostics.
- [x] 1.7 Create the centralized CSS token stylesheet and an automated raw color/fixed-size check with only the agreed exemptions; verify a deliberately non-tokenized fixture fails and authored component styles pass.

## 2. MVP Persistence

- [x] 2.1 Write failing repository and migration tests for Calendar/Twos cache and freshness metadata, Twos pending operations and mutation receipts, notification subscriptions/preferences, and required operational state; verify the new tests fail for the expected missing schema behavior.
- [x] 2.2 Implement the limited Drizzle schemas, shared database initialization, WAL/busy-timeout settings, and transactional repositories without meal-planning or shopping-list tables; verify persistence tests pass against a disposable SQLite database.
- [x] 2.3 Generate and review the initial migration instead of using production `db:push`; verify first migration, repeated migration, and initialization on a fresh disposable database all succeed.
- [x] 2.4 Implement and document database backup and restore before forward migration on `pi2`; verify a populated pre-migration database can be backed up, migrated, and restored without changing the original backup.

## 3. Hermes Chat Vertical Slice

- [x] 3.1 Write failing protocol tests from the verified Hermes fixtures for connection, capability negotiation, sessions, history, message/tool events, commands, approvals, clarification, delegation, interruption, reconnect replay, and malformed frames; verify failures identify the unimplemented bridge behaviors.
- [x] 3.2 Implement a validated Hermes JSON-RPC WebSocket client with correlation IDs, capability checks, bounded frames, reconnect backoff, and redacted structured diagnostics; verify it works through the laptop tunnel and against a loopback fixture.
- [x] 3.3 Implement the session bridge for create/list/open/close, history, prompt submission, command catalog/dispatch, approvals, clarification, subagent status/steering/interruption, and turn cancellation; verify contract tests cover every advertised operation and hide unavailable optional controls.
- [x] 3.4 Implement reconnect reconciliation using authoritative history, in-flight state, open requests, and replay cursors without blindly resubmitting ambiguous prompts; verify a disconnect-after-acceptance test restores state without a duplicate prompt.
- [x] 3.5 Add same-origin action endpoints and an SSE event endpoint between the PWA and bridge; verify API tests cover stream resume, late approval, client disconnect, invalid actions, and multiple tabs observing one session.
- [x] 3.6 Build the responsive chat/session UI with separate assistant, tool, status, approval, command/skill, and subagent presentations; verify browser tests exercise a streamed tool-assisted response and all interactive request states at phone and tablet widths.
- [x] 3.7 Run an end-to-end development test from the laptop through the SSH tunnel to Hermes on `pi2`, including a Hermes restart during a turn; verify sessions recover as specified or fail in a visible, non-duplicating state.

## 4. Read-Only Google Calendar

- [x] 4.1 Write failing Google adapter tests for bounded date ranges, pagination, event normalization, chronological sorting, credential failure, timeout, stale-cache fallback, and the absence of mutation operations; verify the expected adapter contract failures occur.
- [x] 4.2 Implement the server-only read-only Google Calendar adapter, freshness cache, and calendar endpoint; verify adapter/API tests pass and no Google credential appears in client output, browser caches, Hermes tool output, or logs.
- [x] 4.3 Build the responsive Calendar view with date-range navigation and current, stale, and unavailable states; verify browser tests cover all-day and timed events plus stale fallback without horizontal page scrolling.
- [x] 4.4 Implement a typed, bounded Hermes Calendar read tool with source and freshness metadata and no mutation capability; verify tool tests answer date-range queries and reject mutation-shaped requests.

## 5. Twos Integration and Offline Retry

- [x] 5.1 Write failing Twos adapter tests for the verified fields, pagination, confirmed supported mutations, pending state, rejection, conflict, timeout, and duplicate retry; verify unsupported operations are absent from the adapter contract.
- [x] 5.2 Implement the server-only Twos adapter, pending-operation repository, reconciliation logic, and Twos endpoints only for contract-confirmed operations; verify tests never present an unconfirmed mutation as synchronized.
- [x] 5.3 Build the responsive Twos view with read, supported mutation, pending, conflict, retry, and failure states; verify browser tests cover successful completion and rejected/offline mutation flows.
- [x] 5.4 Write failing IndexedDB queue tests for persistence across close/reopen, stable mutation IDs, ordering, duplicate retry, conflicts, and retained rejected input; verify the tests fail before synchronization implementation.
- [x] 5.5 Implement the Twos offline mutation envelope and retry coordinator triggered on initial load, `online`, and foreground/resume, with opportunistic Background Sync only where supported; verify queue tests pass without enabling the Background Sync API.
- [x] 5.6 Add visible pending, stale, failed, confirmed, and conflict states to the Twos UI; verify an offline browser test queues work, survives reopen, synchronizes on resume, and never silently discards input.
- [x] 5.7 Implement typed, bounded Hermes Twos read tools and only contract-confirmed mutation tools with source, freshness, and synchronization metadata; verify tool tests prohibit unsupported operations and secret-bearing fields.

## 6. Hermes Data-Tool Packaging on pi2

- [x] 6.1 Build shared Calendar and Twos tool definitions on top of domain adapters and repositories rather than arbitrary database queries; verify schema tests cover typed inputs, outputs, errors, result limits, provenance, freshness, and prohibited Calendar/SQL/secret access.
- [x] 6.2 Package the local tool host for the transport supported by the installed Hermes version on `pi2`, preferring stdio or loopback-only communication; verify it opens no tailnet/public listener and starts under the documented Hermes configuration.
- [x] 6.3 Add contract-fixture tests that run entirely on the laptop and a deployed acceptance test that runs Hermes and the packaged tool host together on `pi2`; verify Hermes answers questions spanning cached Calendar and Twos data without exposing credentials or push subscription details.

## 7. PWA Installation, Caching, and Responsive Shell

- [x] 7.1 Add the web app manifest, application identity, complete icon set, theme metadata, and SvelteKit service worker entry; verify the production build contains valid install metadata and required generated assets.
- [x] 7.2 Implement versioned application-shell caching and offline navigation fallback while excluding API responses, credentials, and private notification data; verify cache inspection and offline browser tests load the shell and label cached integration data stale.
- [x] 7.3 Build shared phone/tablet navigation and route-level loading, empty, stale, disconnected, and failure states for chat, Calendar, Twos, and settings; verify Playwright covers representative phone and tablet viewports without horizontal page scrolling.
- [x] 7.4 Run the token enforcement check across all authored CSS and Svelte styles; verify every design color and fixed size uses a CSS custom property except `0`, percentages, `auto`, viewport units, and media-query breakpoints.

## 8. Notifications and Scheduling

- [x] 8.1 Write failing tests for explicit permission flow, per-device subscription/preferences, minimal payloads, category opt-out, trigger deduplication, invalid subscriptions, and delivery failures; verify no notification can be subscribed or sent without the required state.
- [x] 8.2 Implement VAPID-backed subscription endpoints, delivery service, and per-device status without logging endpoints or key material; verify push service tests pass and invalid subscriptions become visibly disabled.
- [x] 8.3 Implement and supervise a scheduler on `pi2` for Hermes completion/action-required, upcoming Calendar, due Twos, and persistent synchronization-failure triggers; verify time-controlled tests deduplicate triggers and respect every category preference.
- [x] 8.4 Add notification settings and service-worker notification display/navigation behavior; verify browser tests cover permission grant, denial, opt-out, display, and opening the relevant route.
- [ ] 8.5 Validate visible Web Push on supported installed Android and iOS Home Screen PWAs against the `pi2` deployment; verify a device test record captures OS/browser versions, permission behavior, delivery, route opening, and the absence of silent-sync assumptions.

## 9. pi2 Deployment, Operations, and Release

- [x] 9.1 Invoke `observability-instrumentation` and add correlated, redacted diagnostics for Hermes connection/replay, Calendar/Twos freshness and failures, Twos queue depth/conflicts, scheduler runs, and push outcomes; verify tests prove prompts, personal records, credentials, and subscription endpoints are excluded by default.
- [x] 9.2 Create the `pi2` production deployment and supervision configuration with SvelteKit exposed only through Tailscale HTTPS and Hermes/data-tool listeners restricted to loopback or stdio; verify listener inspection and remote connection tests match those boundaries.
- [x] 9.3 Document laptop setup, tunnel lifecycle, protocol fixtures, `pi2` deployment, startup ordering, environment provisioning, Google/Twos setup, VAPID setup, migrations, backup/restore, process supervision, device limitations, and incident handling; verify a clean-machine checklist reaches a healthy development connection and a healthy `pi2` deployment without undocumented steps.
- [x] 9.4 Invoke `doubt-driven-review` before finalizing migration, browser endpoints, Hermes data tools, remote-development tunnel, and rollback boundaries; resolve all blocking findings and verify accepted residual risks are recorded in design or operating documentation.
- [x] 9.5 Run the complete quality gate with `pnpm check`, `pnpm lint`, `pnpm test`, and `pnpm build`; verify all commands pass from a clean checkout.
- [ ] 9.6 Rehearse production startup on `pi2`, listener verification, database backup/migration, Hermes restart during a turn, Google/Twos outage, queued Twos recovery, push failure, previous-artifact rollback, and snapshot restore; verify each drill produces the documented visible state and recovery outcome.
