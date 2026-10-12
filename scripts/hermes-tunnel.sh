#!/usr/bin/env bash
set -euo pipefail

command_name="${1:-}"
ssh_target="${HERMES_SSH_TARGET:-pi2}"
local_host="${HERMES_TUNNEL_HOST:-127.0.0.1}"
local_port="${HERMES_TUNNEL_PORT:-19119}"
remote_port="${HERMES_REMOTE_PORT:-9119}"

usage() {
	cat <<'USAGE'
Usage: scripts/hermes-tunnel.sh <forward|check|env>

Environment:
  HERMES_SSH_TARGET  SSH host alias for pi2 (default: pi2)
  HERMES_TUNNEL_HOST Local bind address (default: 127.0.0.1)
  HERMES_TUNNEL_PORT Local forwarded port (default: 19119)
  HERMES_REMOTE_PORT Hermes loopback port on pi2 (default: 9119)
USAGE
}

case "$command_name" in
	forward)
		exec ssh -N -T \
			-o ExitOnForwardFailure=yes \
			-o ServerAliveInterval=30 \
			-o ServerAliveCountMax=3 \
			-L "${local_host}:${local_port}:127.0.0.1:${remote_port}" \
			"$ssh_target"
		;;
	check)
		curl --fail --silent --show-error --max-time 5 \
			"http://${local_host}:${local_port}/api/health"
		printf '\n'
		;;
	env)
		printf 'HERMES_GATEWAY_URL=ws://%s:%s/api/ws\n' "$local_host" "$local_port"
		printf 'HERMES_HEALTH_URL=http://%s:%s/api/health\n' "$local_host" "$local_port"
		;;
	*)
		usage >&2
		exit 64
		;;
esac
