# src/lib/server/tools

| File                              | Purpose                                                                                                                                                                 |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dashboard-tools.fixture.json`    | Pins stdio tool names, read bounds, required metadata, and prohibited capabilities. See change: `hermes-dashboard-mvp`.                                                 |
| `dashboard-tools.fixture.spec.ts` | Verifies packaged registry matches pinned tool contract and excludes every prohibited capability. See change: `hermes-dashboard-mvp`.                                   |
| `host.spec.ts`                    | Verifies MCP tool discovery, structured results, and generic non-secret errors over an in-memory transport. See change: `hermes-dashboard-mvp`.                         |
| `host.ts`                         | Exposes registry definitions and execution through the MCP server protocol without opening a listener. See change: `hermes-dashboard-mvp`.                              |
| `registry.spec.ts`                | Verifies strict shared definitions, bounds, provenance, freshness, safe errors, and prohibited Calendar/SQL/secret/deletion access. See change: `hermes-dashboard-mvp`. |
| `registry.ts`                     | Dispatches Calendar and Twos domain tools through injected services with normalized non-secret errors. See change: `hermes-dashboard-mvp`.                              |
| `stdio-entry.ts`                  | Wires validated environment, shared SQLite repositories, domain adapters, and MCP stdio transport. See change: `hermes-dashboard-mvp`.                                  |
