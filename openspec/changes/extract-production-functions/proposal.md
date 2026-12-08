## Why

Named production helpers are concentrated in several large modules, making ownership, reuse, testing, and navigation harder than necessary. Extracting them into focused domain folders aligns the codebase with the preferred one-function-per-file organization without changing runtime behavior.

## What Changes

- Extract named production helper functions from multi-function server, client, route-page, and page-facing Svelte component modules into focused files.
- Group related helpers under domain folders such as `config/`, `security/`, `notifications/`, `date-utils/`, `hermes/`, `twos/`, `notification/`, and nearby page/component helper folders.
- Preserve existing public import paths through facade re-exports where APIs are already consumed externally.
- Prefer function declarations in extracted TypeScript modules.
- Keep tests, scripts, tiny callbacks, class/object methods, worker handlers, and Svelte UI/lifecycle/event handlers outside this refactor; extract Svelte parsing, normalization, API, collection, date, label, derived-state, and type-guard helpers.
- Update directory documentation and verify all existing behavior remains unchanged.

## Capabilities

### New Capabilities

None. This is an internal organization refactor.

### Modified Capabilities

None. No externally observable requirements change.

## Impact

Affected code includes TypeScript production modules and import structure under `src/lib/server/`, `src/lib/client/`, `src/lib/components/`, and `src/routes/`. Existing APIs, database schemas, migrations, network contracts, dependencies, and user-visible behavior remain unchanged.

## Discipline Skills

`security-hardening`, `doubt-driven-review`
