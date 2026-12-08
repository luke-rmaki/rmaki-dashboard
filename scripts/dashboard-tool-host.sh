#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
APP_ROOT="${RMAKI_APP_ROOT:-$(cd -- "$SCRIPT_DIR/.." && pwd)}"
ENV_FILE="${RMAKI_ENV_FILE:-/etc/rmaki-dashboard/dashboard.env}"
NODE_BINARY="${RMAKI_NODE_BINARY:-$(command -v node || true)}"
if [[ -z "$NODE_BINARY" && -x "$HOME/.local/bin/node" ]]; then
  NODE_BINARY="$HOME/.local/bin/node"
fi

if [[ -z "$NODE_BINARY" ]]; then
  printf '%s\n' 'Dashboard tool host Node runtime is unavailable' >&2
  exit 1
fi
if [[ ! -r "$ENV_FILE" ]]; then
  printf '%s\n' 'Dashboard tool host environment is unavailable' >&2
  exit 1
fi
if [[ ! -f "$APP_ROOT/dist-tools/host.js" ]]; then
  printf '%s\n' 'Dashboard tool host artifact is unavailable' >&2
  exit 1
fi

set -a
# shellcheck disable=SC1090
source "$ENV_FILE"
set +a

exec "$NODE_BINARY" "$APP_ROOT/dist-tools/host.js"
