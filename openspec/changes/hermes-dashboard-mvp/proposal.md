## Why

A single-user, mobile-friendly dashboard is needed to make the existing Hermes agent and essential planning integrations available from iOS and Android over Tailscale. The MVP should unify Hermes interaction, read-only Google Calendar context, and Twos task management without introducing unrelated personal-planning domains.

## What Changes

- Add an installable SvelteKit PWA optimized for iOS and Android.
- Add a rich Hermes chat interface supporting streamed responses, sessions, skills, slash commands, approvals, and subagent activity through the Hermes TUI Gateway.
- Run the production dashboard beside Hermes on `pi2` and connect through loopback-only services.
- Support laptop development against Hermes on `pi2` through an SSH tunnel carried over Tailscale, without exposing the Hermes Gateway directly.
- Add read-only Google Calendar access for the dashboard and Hermes.
- Add Twos API integration for the dashboard and Hermes, limited to operations confirmed by the available API.
- Expose persisted Calendar and Twos integration data to Hermes through typed, least-privilege tools rather than direct database access.
- Add offline caching, queued retry for supported Twos mutations, and visible Web Push notifications; do not depend on iOS Background Sync.
- Require centralized CSS custom properties for all design colors and fixed sizing values. Exempt `0`, percentages, `auto`, viewport units, and media-query breakpoints.
- Omit application login because Tailscale controls network reachability while retaining same-origin request protections and server-only third-party credentials.

## Capabilities

### New Capabilities

- `hermes-chat`: Stream and manage Hermes conversations, commands, skills, approvals, and subagents.
- `calendar-integration`: Read Google Calendar events in the dashboard and make Calendar context available to Hermes.
- `twos-integration`: Read and update supported Twos data in the dashboard and make Twos context available to Hermes.
- `pwa-experience`: Install and operate the dashboard as an offline-tolerant iOS and Android PWA with Web Push notifications and shared design tokens.

### Modified Capabilities

None.

## Impact

- Replaces the generated landing page with a SvelteKit application and server-side integration layer.
- Adds a Hermes TUI Gateway client that uses loopback on `pi2` in production and a local SSH tunnel during laptop development.
- Adds typed Hermes data tools for persisted Calendar and Twos data without arbitrary SQL access.
- Adds SQLite schemas and migrations only for integration cache/freshness state, supported Twos synchronization, notification subscriptions, and operational metadata required by this MVP.
- Adds Google Calendar credentials, Twos credentials, Web Push keys, and Hermes connection configuration as server-only environment settings.
- Adds PWA manifest, service worker, caching policy, notification delivery, responsive design tokens, and `pi2` deployment documentation.
- Adds third-party API, WebSocket, persistence, MCP/tooling where required, and PWA dependencies with unit, integration, and browser-level test coverage.

## Discipline Skills

`security-hardening`, `observability-instrumentation`, `doubt-driven-review`
