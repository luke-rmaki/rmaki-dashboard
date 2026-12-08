# Production operations

## Topology and ownership

`home.rmaki.tech` is an exact DNS-only Cloudflare A record for pi2's Tailscale IPv4. App Platform Caddy terminates HTTPS on that address and reverse-proxies only to the dashboard at `127.0.0.1:4173`.

The dashboard runs as the user unit `rmaki-dashboard.service`. On `pi2`, the separate system unit `hermes-gateway.service` owns `127.0.0.1:9119`. Do not start the legacy `rmaki-hermes-serve.service` user unit alongside it. The dashboard and Hermes must never bind a Tailscale, LAN, or wildcard listener. The Calendar/Twos tool host is stdio-only.

## Protected environment

The production environment is `/home/luke/.config/rmaki-dashboard/dashboard.env`, owned by Luke with mode `0600`; its directory has mode `0700`. Do not copy it into a release, Git, Hermes configuration, browser storage, or logs.

Required values:

- `APP_ENV=production`
- `DATABASE_URL=/home/luke/.local/state/rmaki-dashboard/dashboard.sqlite`
- `HERMES_GATEWAY_URL=ws://127.0.0.1:9119/api/ws` and its matching `HERMES_GATEWAY_TOKEN`
- Google OAuth client ID, secret, refresh token, and comma-separated calendar IDs. The refresh token must have `https://www.googleapis.com/auth/calendar.readonly`.
- Exactly one Twos transport: HTTP `TWOS_MCP_URL` (and optional `TWOS_MCP_AUTH_TOKEN`) or stdio `TWOS_MCP_COMMAND`/`TWOS_MCP_ARGS_JSON`.
- VAPID public/private keys and `VAPID_SUBJECT`.
- `APP_ALLOWED_HOSTS=home.rmaki.tech`, `APP_ALLOWED_ORIGINS=https://home.rmaki.tech`, and `TRUSTED_PROXY_HOPS=1`.

Validate non-secret integration behavior from the laptop before deployment: Calendar OAuth refresh plus a bounded read, Twos `list_lists`, and VAPID key loading. Report only status/counts, never values or provider records.

## Laptop development

Use the private laptop `.env` and tunnel Hermes over SSH/Tailscale:

```sh
scripts/hermes-tunnel.sh forward
scripts/hermes-tunnel.sh check
scripts/hermes-tunnel.sh env
pnpm dev
```

The tunnel binds to `127.0.0.1:19119` by default. Verify `ss -ltnp` shows no non-loopback listener, then stop the foreground tunnel with Ctrl-C. See [development.md](development.md) and [hermes-gateway-contract.md](hermes-gateway-contract.md).

## Release and startup

The default staging tree is `/home/luke/Projects/rmaki-dashboard`. To stage without modifying that tree, use a fresh directory and set `RMAKI_STAGING_ROOT` to its absolute path when running `release.sh`. A release is a copied, built staging tree below `/home/luke/Projects/rmaki-dashboard-releases`. The service reads the stable `/home/luke/Projects/rmaki-dashboard-current` symlink; the prior target is retained at `/home/luke/Projects/rmaki-dashboard-previous`.

1. Sync source to staging without `.env`, SQLite state, build output, or dependencies.
2. On pi2, install dependencies and build from staging with `node --env-file=/home/luke/.config/rmaki-dashboard/dashboard.env`. Take a verified SQLite backup before activation. Apply reviewed Drizzle migrations only when the release changes the schema.
3. Activate the verified artifact:

   ```sh
   cd /home/luke/Projects/rmaki-dashboard
   ./deploy/pi2/release.sh activate <release-id>
   ```

4. Verify services and boundary:

   ```sh
   systemctl --user is-active rmaki-dashboard.service
   systemctl is-active hermes-gateway.service
   curl --fail http://127.0.0.1:9119/api/health
   curl --fail -H 'Host: home.rmaki.tech' http://127.0.0.1:4173/health
   ss -ltnp | grep -E '127\.0\.0\.1:(4173|9119)'
   ```

5. Install the explicit App Platform Caddy fragment at `/etc/caddy/app-platform/apps/home.caddy`, validate the aggregate with the protected Cloudflare token, restart `app-platform-caddy.service`, then verify `https://home.rmaki.tech/health` with certificate verification.

Caddy provides DNS-01 certificates using the protected Cloudflare token. Do not substitute Tailscale Serve, Funnel, a Cloudflare proxy, or a wildcard route.

## Database and rollback

Use [database-operations.md](database-operations.md) before each forward migration. The backup belongs with the release ID and migration log.

To roll back a release after determining that its schema is compatible, run:

```sh
/home/luke/Projects/rmaki-dashboard/deploy/pi2/release.sh rollback
curl --fail -H 'Host: home.rmaki.tech' http://127.0.0.1:4173/health
```

The failed artifact remains as `previous`. If schema compatibility is uncertain, stop `rmaki-dashboard.service`, restore the paired database backup, then roll back the artifact. Never assume a down migration.

## Notifications and device limits

Notification permission is requested only from Settings after an explicit user action. The dashboard stores a per-device subscription and category preferences; push payloads are intentionally minimal. iOS Home Screen PWAs do not guarantee Background Sync, so queued Twos writes retry on next load, online event, or foreground/resume.

Use [device-pwa-validation.md](device-pwa-validation.md) for the required Android and iOS validation record. Do not mark a subscription healthy solely because a server send succeeds: confirm a visible device notification and its route opening.

## Incident checks

- **Dashboard unavailable:** check `systemctl --user status rmaki-dashboard.service`, `/health`, the `current` release target, and loopback port 4173. Use the release rollback only after compatibility review.
- **Hermes unavailable:** check the system unit `hermes-gateway.service`, `http://127.0.0.1:9119/api/health`, and port 9119. The dashboard must show a recoverable connection state; do not widen the listener.
- **Calendar or Twos unavailable:** verify the dashboard exposes stale/unavailable status; check only allowlisted diagnostic event names and upstream credential validity. Do not print provider responses or credentials.
- **Twos queue conflict/failure:** retain the queued mutation and resolve or retry visibly; do not claim confirmation before Twos confirms it.
- **Push failure:** invalid subscriptions become disabled. Re-enable from the device only after checking device/browser support and permissions.
- **Caddy/DNS failure:** validate the aggregate configuration, confirm the exact DNS-only record and Tailscale listener, and test `--resolve` before altering DNS.

Diagnostics carry `x-request-id` and allowlisted event fields. Prompts, credentials, personal records, and push endpoints are not valid diagnostic output.

## Finalization review reconciliation

The independent adversarial review checked certificate, browser-boundary, rollback, diagnostics, and tunnel risks. Caddy uses DNS-01 with its root-owned Cloudflare token, and trusted HTTPS passed both direct `--resolve` and normal DNS checks. The global SvelteKit request hook applies expected-host and mutating-origin checks; endpoint and diagnostics tests cover rejected boundary requests and excluded sensitive fields. `scripts/hermes-tunnel.sh` explicitly forwards only `127.0.0.1` by default, with listener inspection required before use.

The actionable rollback finding was stale SQLite `-wal`/`-shm` sidecars; restore now preserves them with the replaced database and has a regression test. A dashboard process becoming active does not mean Hermes is immediately reachable; this is accepted by design because the dashboard must present Hermes as recoverable/unavailable instead of failing startup or widening the listener. Verify the Hermes service and its loopback health separately during every startup and incident check.
