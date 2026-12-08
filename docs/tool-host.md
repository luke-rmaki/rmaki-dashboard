# Hermes dashboard tool host

The dashboard exposes Calendar and Twos data to Hermes through a local MCP **stdio** process. The host does not bind an HTTP, tailnet, or public listener. Hermes 0.21.5 on `pi2` was verified to discover all six tools through its supported `mcp add --command` transport.

## Build and package

Build the deployable Node entry alongside the SvelteKit artifact:

```bash
pnpm build:tools
```

The command creates `dist-tools/host.js`. A production release must contain:

- `dist-tools/host.js`
- `scripts/dashboard-tool-host.sh`
- production `node_modules`
- the migrated dashboard SQLite database

`drizzle-orm` is a production dependency because the tool process reads the same repositories as the dashboard.

## Environment boundary

Store production variables in `/home/luke/.config/rmaki-dashboard/dashboard.env` with mode `0600`, outside the release. Do not put Google, Twos, Hermes, VAPID, or database credentials in Hermes configuration. The wrapper reads the environment file before starting Node.

The wrapper accepts only deployment paths through its process environment:

- `RMAKI_APP_ROOT`: current release directory
- `RMAKI_ENV_FILE`: protected dashboard environment file
- `RMAKI_NODE_BINARY`: optional absolute Node path when the Hermes service PATH does not contain Node

## Hermes configuration on `pi2`

Register the production release as a stdio MCP server. `--env` persists only paths, not integration credentials.

```bash
printf 'y\n' | hermes mcp add rmaki-dashboard \
  --command /home/luke/Projects/rmaki-dashboard-current/scripts/dashboard-tool-host.sh \
  --env \
    RMAKI_APP_ROOT=/home/luke/Projects/rmaki-dashboard-current \
    RMAKI_ENV_FILE=/home/luke/.config/rmaki-dashboard/dashboard.env \
    RMAKI_NODE_BINARY=/home/luke/.local/share/node-v24.16.0/bin/node

hermes mcp test rmaki-dashboard
hermes mcp list
```

Expected discovery:

- `calendar.read_events`
- `twos.read_tasks`
- `twos.create_task`
- `twos.update_task`
- `twos.set_reminder`
- `twos.remove_reminder`

Calendar mutations, Twos deletion, arbitrary SQL, credentials, push subscriptions, and filesystem access are not registered.

## Verification and incident handling

1. Run `hermes mcp test rmaki-dashboard`; it must connect and discover exactly six tools.
2. While the host is running, inspect `ss -ltnp`; the tool-host PID must own no listener.
3. If discovery fails, run `pnpm build:tools`, confirm the release has production dependencies, check protected file readability as the Hermes service user, and rerun the MCP test.
4. Do not print the environment file or upstream error bodies. The host returns generic execution errors and writes only a generic startup failure to stderr.
5. Remove a broken registration with `hermes mcp remove rmaki-dashboard`, repair the release or environment, then add it again.

The deployed acceptance drill on 2026-10-09 used an isolated migrated SQLite fixture on `pi2`. Hermes invoked both read tools and returned `Fixture family appointment` plus `Fixture call plumber`; the result contained no credential or push-subscription fields. Temporary registration and package files were removed after the drill.
