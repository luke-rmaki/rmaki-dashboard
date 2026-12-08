## Context

The repository is a generated Svelte 5 / SvelteKit 3 application using `adapter-node`, Drizzle, and SQLite. It has no existing product behavior, service worker, database schema implementation, or integration adapters. See `proposal.md` for motivation and the delta specs for observable behavior.

Development occurs on a laptop while the existing Hermes process runs on `pi2`. Production will run the built dashboard on `pi2` beside Hermes. Mobile clients reach the production dashboard over Tailscale, while Hermes remains loopback-only in production.

The relevant Hermes interface is its TUI Gateway JSON-RPC protocol over WebSocket. It exposes sessions, command catalogs, streamed message and tool events, approvals and clarification requests, delegation state, reconnect state, and event replay. The installed Hermes version remains an external contract whose capabilities must be verified. Google and Twos credentials, Web Push private keys, Hermes connection credentials, and internal data-tool credentials remain server-only.

Installed iOS PWAs support visible Web Push but do not provide a reliable Background Sync API. Offline Twos writes therefore require local durable queuing and retry on application start, resume, and connectivity events.

## Goals / Non-Goals

**Goals:**

- Keep Hermes as the sole implementation of agent sessions, skills, slash commands, tools, and subagents.
- Support productive laptop development against Hermes on `pi2` without directly exposing the Hermes Gateway.
- Run the production dashboard and Hermes together on `pi2` using loopback communication.
- Give Hermes typed access to Calendar and Twos data persisted or cached by the dashboard without arbitrary SQL or secret access.
- Keep third-party integrations, synchronization, persistence, notification delivery, and security policy server-side.
- Make stale data, pending Twos writes, conflicts, and integration failures visible rather than optimistic or silent.
- Enforce one shared CSS token system for colors and fixed dimensions across all screens.

**Non-Goals:**

- Meal planning, shopping lists, recipes, ingredients, pantry, nutrition, or automatic shopping generation.
- Multi-user identity, authorization, tenancy, or internet exposure outside Tailscale.
- Reimplementing Hermes agent behavior or supporting a second agent protocol in the MVP.
- Google Calendar mutation.
- Silent background execution guarantees on iOS.
- Arbitrary SQL access for Hermes.
- Native iOS or Android applications.

## Decisions

### Use environment-specific Hermes connectivity without changing the application protocol

Production will run SvelteKit on `pi2` and connect to the Hermes TUI Gateway through a loopback WebSocket. The Gateway will not listen on a tailnet or public interface.

During development, the laptop will create an SSH local-port forward over Tailscale to the Hermes loopback listener on `pi2`. The development server connects to the local end of that tunnel, so the application uses the same configured WebSocket contract in both environments. The development workflow will verify the tunnel before starting or clearly report that Hermes is unavailable.

Directly binding the Gateway to the tailnet was rejected because it increases exposure and creates a second security configuration. Building a separate mock-only Hermes implementation was rejected because contract mocks cannot replace regular testing against the installed agent.

### Use SvelteKit as both PWA host and browser-facing integration boundary

`adapter-node` will produce one dashboard service for `pi2`. Browser code communicates only with same-origin SvelteKit routes. The server owns Google, Twos, SQLite, notification, and Hermes-facing adapters.

The server will maintain the Hermes JSON-RPC connection and adapt verified Gateway methods and events into application-level types. Browser actions use same-origin HTTP requests, and normalized session events stream through SSE. This keeps the PWA from becoming a transparent JSON-RPC client and gives the server one place to apply validation, reconnect logic, and redaction.

A browser-only SPA was rejected because it would expose credentials and cannot safely reach the host's loopback from a phone. A second general-purpose web backend was rejected as unnecessary operational duplication.

### Use Hermes TUI Gateway JSON-RPC as the primary control plane

The bridge will advertise supported server-request handling and use capability discovery rather than assuming every installed Hermes version exposes every optional control. A request correlation ID will connect each user action, Gateway request, streamed event, and diagnostic record.

On reconnect, the bridge will restore authoritative session history, in-flight turn data, open requests, and events available after the last accepted cursor. It will not blindly repeat a prompt whose submission outcome is ambiguous; it will reconcile against Hermes state or show a recoverable unresolved state.

The OpenAI-compatible API remains a diagnostic fallback rather than the MVP control plane. ACP was rejected because it is IDE-oriented, and terminal parsing was rejected because it is not a stable structured interface.

### Normalize Google Calendar and Twos behind server-side domain adapters

The Google adapter will request bounded date ranges, normalize event fields, cache only data needed by the dashboard and Hermes, sort results consistently, and report source and freshness. It will expose no mutation operation.

The Twos adapter will first verify the deployed API's authentication, fields, identifiers, pagination, mutation support, conflict behavior, and idempotency behavior. It will implement only confirmed operations. A Twos mutation remains pending until the API confirms it; rejection or conflict remains visible and retryable.

Both adapters will enforce timeouts, bounded result sizes, redacted errors, and explicit unavailable or stale states. Raw provider payloads will not become the dashboard's public contract.

### Limit SQLite to MVP integration and operational state

Drizzle migrations will manage only Calendar/Twos cache and freshness metadata, supported Twos pending operations and mutation receipts, notification subscriptions and preferences, and operational state required by this MVP. There will be no meal-planning or shopping-list schema.

SQLite transactions and stable mutation IDs will make Twos retries idempotent where the verified provider contract permits. Production deployment will create a database backup before forward migrations and use reviewed generated migrations rather than schema push.

### Expose persisted integration data to Hermes through typed local tools

Calendar and Twos tool definitions will reuse the dashboard's domain adapters and repositories. They will provide bounded typed reads with source, freshness, and synchronization metadata. Mutating tools will be limited to Twos operations confirmed by the provider contract. Calendar mutations, arbitrary SQL, credentials, push subscription details, and unrestricted filesystem access are excluded.

In production, Hermes on `pi2` will launch or connect to the packaged local tool host through a loopback-only or stdio transport supported by the installed Hermes version. Day-to-day laptop tests will exercise the tool definitions against contract fixtures and local integration state; full Hermes-to-tool acceptance tests will run from the deployed `pi2` artifact so Hermes and the tool host share the production data boundary.

Direct database access was rejected because it couples Hermes to migrations and makes least-privilege enforcement difficult. Exposing a development MCP endpoint from the laptop to `pi2` was rejected as unnecessary for the MVP; deploy-to-`pi2` acceptance tests provide the real cross-process check without creating another remote interface.

### Queue only supported offline Twos mutations

The service worker will cache versioned application-shell assets. IndexedDB will store supported Twos mutations using a stable client mutation ID, external task ID where available, expected revision or provider precondition, operation, payload, and creation time. Retry runs on initial load, connectivity restoration, and app foreground or resume. Background Sync can be used opportunistically where supported but is never required.

The server records mutation receipts transactionally. Repeated mutation IDs return the original known outcome, while conflicts remain explicit. Cached Calendar/Twos data and pending Twos changes are visibly marked. API responses, secrets, and private notification material are not placed in the application-shell cache.

### Send visible Web Push from MVP events

The PWA will request notification permission only after an explicit user action and store subscriptions server-side with per-device preferences and delivery status. MVP notification categories cover Hermes completion or action-required events, upcoming Calendar events, due Twos tasks, and persistent synchronization failures. Each category can be disabled.

A small server scheduler on `pi2` will evaluate Calendar/Twos reminder triggers and deduplicate deliveries. Push payloads will minimize personal content on lock screens and open the relevant dashboard route. Silent push will not be used for synchronization. Invalid subscriptions will be disabled rather than retried indefinitely.

### Treat Tailscale as network admission, not browser request integrity

The MVP has no login screen or application identity. Production exposes only the SvelteKit service over Tailscale HTTPS and keeps Hermes and local tool transports on loopback or stdio. State-changing requests validate the expected host and origin, and proxy trust is configured explicitly.

Development uses Tailscale only as the transport for the authenticated SSH tunnel to `pi2`; it does not publish Hermes directly. Secrets are validated at startup and never serialized to client data, tool responses, caches, or default logs. Request bodies and upstream payloads are schema-validated and size-bounded.

### Centralize visual constants as CSS custom properties

A single token stylesheet will define semantic color, spacing, fixed dimension, typography-size, line-height, and radius variables. Component styles must reference these tokens instead of declaring raw values. Literal `0`, percentages, `auto`, viewport units, and media-query breakpoints are exempt because they express layout behavior rather than fixed design values.

A static check will scan authored styles for prohibited raw color and fixed-size values, with narrowly documented exceptions only where CSS syntax cannot consume a custom property.

### Verify behavior at protocol, integration, deployment, and device boundaries

Unit tests will cover normalization, validation, mutation receipts, conflict handling, notification selection, data-tool schemas, and CSS-token enforcement. Contract tests will run against mocked Hermes, Google, and Twos boundaries, including disconnects, pagination, timeouts, malformed data, and secret redaction. Browser tests will cover responsive layouts, offline reopen, queued Twos writes, reconnect, permission denial, and push handling.

Release validation will run the production artifact on `pi2` against its installed Hermes instance and will include an actual supported iOS Home Screen PWA. Chromium tests alone cannot establish iOS notification behavior.

Structured, redacted diagnostics will record correlation IDs, Hermes connection and replay state, integration freshness and failures, Twos queue counts and conflicts, scheduler runs, and push delivery outcomes. Prompt content, credentials, push endpoints, and raw personal records will not be logged by default.

## Risks / Trade-offs

- [Laptop development depends on `pi2` availability and tunnel health] -> Provide an explicit tunnel health check plus protocol fixtures for isolated tests; reserve full integration behavior for connected runs.
- [Hermes Gateway behavior changes across versions] -> Discover capabilities, validate protocol messages, pin a tested Hermes version, and fail visibly when required methods are absent.
- [A disconnect occurs after Hermes accepts a prompt but before acknowledgement] -> Reconcile history and in-flight state; never automatically resubmit an ambiguous prompt.
- [Twos API supports fewer mutations than expected] -> Gate adapter work on contract verification and expose only confirmed operations while preserving read access.
- [Cached external data is mistaken for current data] -> Include source, freshness, and stale/error metadata in UI and Hermes tool results.
- [Offline retries duplicate or overwrite Twos work] -> Use stable mutation IDs, transactional receipts, provider preconditions where available, and visible conflict resolution.
- [Tailscale or SSH configuration accidentally exposes Hermes] -> Keep the Gateway loopback-only, use local forwarding, document listener checks, and test production bindings.
- [Push leaks sensitive content on a lock screen] -> Use minimal configurable payloads and generic action-required wording by default.
- [iOS suspends the PWA before queued work runs] -> Persist every accepted Twos mutation and retry on the next foreground opportunity without promising an offline completion time.
- [Strict token enforcement becomes impractical] -> Limit exemptions to the agreed layout values and document syntax-only exceptions in the static check.

## Migration Plan

1. Verify the installed Hermes Gateway contract on `pi2` and the available Twos API contract; record tested versions and unsupported optional operations.
2. Establish environment validation, security boundaries, CSS tokens, protocol fixtures, and the Tailscale-carried SSH development tunnel.
3. Deliver a laptop-hosted Hermes chat vertical slice through the tunnel, including sessions, streaming, approvals, commands, subagents, and reconnect behavior.
4. Implement Calendar and Twos adapters, the limited SQLite schema, and the responsive integration views.
5. Add typed Calendar/Twos tools and validate them first with contract tests and then from a deployed `pi2` build against Hermes.
6. Add Twos offline retry, the PWA manifest/service worker, scheduling, and Web Push.
7. Deploy the production artifact beside Hermes on `pi2`; verify loopback listeners, Tailscale HTTPS exposure, migrations, process supervision, restart behavior, external outages, and device installation.

Rollback keeps the previous `pi2` application artifact and a pre-migration SQLite backup. If an application rollback is compatible with the migrated schema, restore the artifact only. If compatibility is uncertain, stop writes and restore the paired database backup rather than assuming a reversible down migration. Hermes, Google, and Twos remain independently operable if the dashboard is stopped.
