# Development

## Hermes on pi2

Hermes runs on `pi2`; the SvelteKit development server runs on the laptop. Keep `hermes serve` bound to `127.0.0.1:9119` on `pi2` and carry the connection through SSH over Tailscale.

Start the foreground tunnel in a dedicated terminal:

```sh
scripts/hermes-tunnel.sh forward
```

The default mapping is:

```text
laptop 127.0.0.1:19119 --> SSH/Tailscale --> pi2 127.0.0.1:9119
```

Check the forwarded health endpoint:

```sh
scripts/hermes-tunnel.sh check
```

Print the application URLs:

```sh
scripts/hermes-tunnel.sh env
```

Set `HERMES_GATEWAY_TOKEN` separately in the laptop's private environment. It must match `HERMES_DASHBOARD_SESSION_TOKEN` used by the `hermes serve` process on `pi2`. Never commit either value.

Override the defaults with `HERMES_SSH_TARGET`, `HERMES_TUNNEL_HOST`, `HERMES_TUNNEL_PORT`, or `HERMES_REMOTE_PORT`. The local bind defaults to loopback and must not be widened.

## Boundary checks

Before using the tunnel:

1. On `pi2`, confirm `hermes serve --status` identifies the intended process.
2. On `pi2`, confirm `ss -ltnp` shows Hermes on `127.0.0.1:9119`, not `0.0.0.0` or the Tailscale address.
3. On the laptop, run `scripts/hermes-tunnel.sh check`.
4. Stop the foreground tunnel with `Ctrl-C` when development ends.

The dashboard must show Hermes as unavailable if the tunnel or remote service is down; it must not fall back to direct tailnet exposure.
