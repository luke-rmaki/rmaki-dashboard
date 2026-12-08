## 1. Config and Security

- [x] 1.1 Add destination-import tests for config and security helpers, record the expected missing-module failure, then extract config helpers into `server/config/` while preserving `config.ts` exports; verify focused config tests and `pnpm check` pass.
- [x] 1.2 Extract security helpers and supporting types/constants into `server/security/` while preserving `security.ts` exports and exact boundary behavior; verify focused security tests and `pnpm check` pass.

## 2. Notifications

- [x] 2.1 Add destination-import tests, record the expected missing-module failure, then extract scheduler helpers including date operations into `server/notifications/` and `server/notifications/date-utils/`; verify scheduler tests and `pnpm check` pass.
- [x] 2.2 Extract notification repository/service and endpoint helpers while preserving response and delivery contracts; verify notification service and endpoint tests plus `pnpm check` pass.
- [x] 2.3 Add destination-import tests, record the expected missing-module failure, then extract browser notification helpers into `client/notification/` while preserving `client/notifications.ts` exports; verify client notification tests and `pnpm check` pass.

## 3. Hermes and Twos

- [x] 3.1 Add destination-import tests, record the expected missing-module failure, then extract selected Hermes action, recovery, and SSE helpers into focused files; verify Hermes tests and `pnpm check` pass.
- [x] 3.2 Add destination-import tests, record the expected missing-module failure, then extract selected Twos tool and endpoint helpers, converting `object_schema` to a function declaration; verify Twos tests and `pnpm check` pass.

## 4. Documentation and Completion Gates

- [x] 4.1 Add or update nearest directory `AGENTS.md` records for every changed and new source file with `See change: extract-production-functions`; verify rows are path-alphabetical and complete.
- [x] 4.2 Remove imports made unused by extraction; verify `pnpm test`, `pnpm check`, changed-file Prettier and ESLint, `pnpm build`, and `pnpm build:tools` pass; run `pnpm lint` and confirm its only failures are the 15 documented pre-existing formatting issues outside this change.
- [x] 4.3 Run `code-review` and `code-quality` completion gates, address in-scope findings, and verify `openspec validate extract-production-functions --strict` passes.

## 5. Svelte Pages and Page-Facing Components

- [x] 5.1 Add focused tests for root chat page parsing, normalization, API, collection, request-option, and derived-status helpers; record the expected missing-module failure, then extract them while retaining stateful UI, lifecycle, and gateway event handlers in `+page.svelte`; verify focused chat tests and `pnpm check` pass.
- [x] 5.2 Add focused tests for Calendar route date/range helpers and CalendarView labels; record the expected missing-module failure, then extract them into nearby focused files while retaining navigation/load handlers in Svelte; verify Calendar tests and `pnpm check` pass.
- [x] 5.3 Add focused tests for Twos route mutation transport and TwosView labels; record the expected missing-module failure, then extract them into nearby focused files while retaining load, queue-change, toggle, and retry handlers in Svelte; verify Twos tests and `pnpm check` pass.
- [x] 5.4 Inspect page-facing Svelte modules for actual type guards and remaining non-handler named functions, extract every in-scope instance, and verify no in-scope function declarations remain inline.

## 6. Svelte Documentation and Completion Gates

- [x] 6.1 Update nearest `AGENTS.md` records for changed/new route and component files with preserved history and `See change: extract-production-functions`; verify rows are path-alphabetical and complete.
- [x] 6.2 Run `pnpm test`, `pnpm check`, changed-file Prettier and ESLint, `pnpm build`, and `pnpm build:tools`; run `pnpm lint` and confirm any failures remain limited to documented pre-existing files.
- [x] 6.3 Run independent code review and strict OpenSpec validation, address in-scope findings, and verify zero blocking findings remain.
