## Context

See `proposal.md` for motivation. The codebase already uses domain-oriented directories, but several modules still combine public entrypoints, schemas, constants, and multiple named helpers. Extraction must preserve existing imports and avoid facade-to-helper dependency cycles.

## Goals / Non-Goals

**Goals:**

- Place each selected named production helper in a focused file.
- Extract non-handler Svelte helpers and type guards while retaining UI, lifecycle, stream, and prop callback handlers in components.
- Group files by domain and use nested `date-utils/` where date operations form a cohesive group.
- Preserve behavior, validation order, exact response shapes, and existing public import paths.
- Prefer function declarations and existing snake_case identifiers.
- Keep dependency direction from facade/entrypoint modules toward defining helper modules.

**Non-Goals:**

- Changing public behavior, APIs, schemas, migrations, or dependencies.
- Extracting tiny callbacks, class/object methods, Svelte UI/lifecycle/event handlers, worker event handlers, test helpers, or scripts.
- Splitting cohesive single-entrypoint modules solely to minimize line count.
- Broad renaming or unrelated cleanup.

## Decisions

### Use facade re-exports for compatibility

Existing modules such as `config.ts`, `security.ts`, and `notifications.ts` remain stable import surfaces and re-export moved public symbols. This avoids a repository-wide breaking API change. Direct consumers inside defining domains import helper modules rather than importing back through a facade.

Alternative: update every import to a new path. Rejected because it creates unnecessary churn and removes useful stable boundaries.

### Use one named helper per file, grouped by domain

Selected standalone helpers move to kebab-case files under domain directories. Shared types, schemas, and constants may remain in dedicated non-function modules. Date-specific notification helpers live under `notifications/date-utils/`.

Alternative: retain a single `utils.ts` per domain. Rejected because it recreates the same multi-function concentration under a generic name.

### Extract by domain with focused verification

Each domain is changed and tested independently before proceeding. Existing behavior tests remain the primary regression contract; destination-import tests verify the new module boundaries.

Alternative: perform one mechanical repository-wide move. Rejected because failures would be harder to localize and import cycles easier to introduce.

### Preserve cohesive entrypoints and lifecycle code

Single public entrypoints, factories whose inner closures rely on shared captured state, process lifecycle modules, class methods, object methods, and Svelte UI/lifecycle/event handlers remain together unless a named standalone helper can move without obscuring state ownership.

For Svelte modules, pure parsing, normalization, formatting, date, API, derived-state, collection, and type-guard helpers move to neighboring TypeScript files. Helpers that currently read component state receive that state explicitly where doing so preserves semantics; handlers continue to own state mutation.

Alternative: force every callable into a separate file. Rejected because it would increase indirection and weaken cohesion.

## Risks / Trade-offs

- [Facade/helper import cycle] → Helpers import defining type/schema modules, never runtime facades.
- [Accidental export change] → Preserve facade exports and add destination-import coverage before moving implementations.
- [Behavior drift during moves] → Move logic without semantic edits and run focused tests after each domain.
- [Too many tiny files] → Limit extraction to named production helpers confirmed in scope.
- [Documentation drift] → Add or update nearest directory `AGENTS.md` rows during each domain change.
- [Repository-wide lint debt] → `pnpm lint` currently reports 15 pre-existing Prettier failures under `.pi/` and `docs/device-pwa-validation.md`; require changed-file Prettier and ESLint to pass without broadening this refactor.

## Migration Plan

1. Add destination-import tests for one domain and confirm the expected missing-module failure.
2. Create focused helper modules and move implementations without behavior changes.
3. Preserve old import surfaces with re-exports and run focused tests plus type checking.
4. Repeat for each domain.
5. Run the complete test, check, lint, application build, and tools build gates.

Rollback is a source-only revert; no data or deployment migration is required.
