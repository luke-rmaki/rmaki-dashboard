# Twos integration contract

Validated through the configured Twos MCP server on 2026-10-08. The dashboard integrates with this typed MCP surface rather than relying on undocumented Twos HTTP payloads.

## Authentication and scope

All results are scoped to the authenticated Twos user. The integration requires these server scopes:

- `read:lists`
- `write:lists`
- `read:things`
- `write:things`

Credentials remain server-side. The browser and Hermes tool results must never receive the upstream token.

## Read model

The dashboard uses these bounded operations:

- `list_lists` with zero-based `page`
- `get_list` for one list and its display-ordered things
- `list_things` with page and optional list/status/type/text filters
- `get_thing` for authoritative single-item reconciliation
- `list_reminders` with explicit date bounds, `todos_only: true`, and `include_calendar: false`
- `search` only for discovery, never complete enumeration because results are capped

A read-only probe of `list_lists` and `list_things` returned page size 50 and `has_more: true`. Every paginated adapter path must continue until `has_more` is false or until its explicit dashboard result limit is reached.

Lists expose stable IDs, title, archived/favorited/day-list state, sort, and created/updated timestamps. Things expose stable IDs, list ID, type, text, completion/cancellation, tags, notes, reminder-related fields, created/updated timestamps, and presentation flags. Public dashboard types will normalize only fields required by the MVP.

## Supported mutations

The MVP may expose:

- Create a task with `create_thing` (`type: todo`) after resolving the target list.
- Edit supported task fields with `update_thing`.
- Complete or restore a task with `update_thing.completed`.
- Cancel or restore a task with `update_thing.canceled`.
- Move a task with `update_thing.list_id`.
- Set or remove one reminder with `set_reminder` or `remove_reminder` when the UI exposes reminder controls.

Permanent `delete_thing`, `delete_things`, and list deletion are not MVP operations. Batch mutation is allowed only when the user selected every affected stable ID.

## Conflict and idempotency limits

The MCP mutation contract does not expose an atomic compare-and-set precondition, ETag, revision, or general idempotency key. Twos explicitly does not provide atomic compare-and-set claiming.

Therefore:

- The adapter must fetch current state immediately before mutation when overwriting user-editable fields.
- The local queue stores the last observed `updated` timestamp and refuses automatic overwrite when current state has changed.
- A successful mutation is confirmed by its returned thing or a follow-up `get_thing`.
- An ambiguous timeout after mutation is not automatically reported as success.
- Create retries may be ambiguous because `create_thing` has no idempotency key; the operation remains unresolved until reconciliation can identify one authoritative result.
- Local mutation receipts prevent duplicate dashboard processing but cannot strengthen the upstream Twos contract.

## Error handling

Authentication, timeout, malformed response, unsupported operation, conflict, rejected mutation, and ambiguous completion are separate normalized outcomes. Cached Twos data includes source and last-success metadata and is visibly stale when refresh fails.

The checked-in fixture at `src/lib/server/twos/twos-contract.fixture.json` captures the supported operation matrix and probed response shapes used by adapter contract tests.
