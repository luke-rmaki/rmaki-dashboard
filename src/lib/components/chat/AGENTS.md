# src/lib/components/chat

| File                           | Purpose                                                                                                                                                                             |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ChatDashboard.svelte`         | Renders tokenized phone/tablet chat shell with separate message, tool, status, request, command, and subagent states. See change: `hermes-dashboard-mvp`.                           |
| `ChatDashboard.svelte.spec.ts` | Verifies streamed/tool/request/subagent presentations, action callbacks, submission lock, and no horizontal overflow at phone/tablet viewports. See change: `hermes-dashboard-mvp`. |
| `types.ts`                     | Defines browser-safe session, connection, run, and discriminated timeline presentation types. See change: `hermes-dashboard-mvp`.                                                   |
