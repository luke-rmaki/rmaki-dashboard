#!/usr/bin/env bash
set -euo pipefail

command_name="${1:-}"
release_id="${2:-$(date -u +%Y%m%dT%H%M%SZ)}"
staging_root="${RMAKI_STAGING_ROOT:-/home/luke/Projects/rmaki-dashboard}"
release_root="${RMAKI_RELEASE_ROOT:-/home/luke/Projects/rmaki-dashboard-releases}"
current_link="${RMAKI_CURRENT_LINK:-/home/luke/Projects/rmaki-dashboard-current}"
previous_link="${RMAKI_PREVIOUS_LINK:-/home/luke/Projects/rmaki-dashboard-previous}"
service_name="${RMAKI_SERVICE_NAME:-rmaki-dashboard.service}"

usage() {
	cat <<'USAGE'
Usage: deploy/pi2/release.sh <activate|rollback> [release-id]

activate copies the prepared staging tree into a timestamped release directory, switches the
stable current symlink, preserves the prior current release, and restarts the dashboard service.
rollback switches current to the preserved previous release and retains the failed release as previous.
USAGE
}

replace_link() {
	local target="$1"
	local link_path="$2"
	local next_link="${link_path}.next"
	ln -s "$target" "$next_link"
	mv -Tf "$next_link" "$link_path"
}

restart_and_check() {
	systemctl --user restart "$service_name"
	systemctl --user is-active --quiet "$service_name"
}

current_target() {
	if [[ -L "$current_link" ]]; then
		readlink -f "$current_link"
	fi
}

activate_release() {
	local target="$1"
	local current
	current="$(current_target || true)"
	if [[ -n "$current" && "$current" != "$target" ]]; then
		replace_link "$current" "$previous_link"
	fi
	replace_link "$target" "$current_link"
	restart_and_check
}

case "$command_name" in
	activate)
		if [[ ! "$release_id" =~ ^[A-Za-z0-9._-]+$ ]]; then
			echo 'Release ID may contain only letters, numbers, dot, underscore, and hyphen' >&2
			exit 64
		fi
		if [[ ! -d "$staging_root/build" || ! -d "$staging_root/node_modules" ]]; then
			echo 'Staging tree must contain a built artifact and node_modules' >&2
			exit 1
		fi
		release_path="$release_root/$release_id"
		if [[ -e "$release_path" ]]; then
			echo "Release already exists: $release_path" >&2
			exit 1
		fi
		install -d -m 700 "$release_root"
		mkdir -m 700 "$release_path"
		cp -a "$staging_root/." "$release_path/"
		activate_release "$release_path"
		printf '%s\n' "$release_path"
		;;
	rollback)
		if [[ ! -L "$previous_link" ]]; then
			echo 'No previous release is available for rollback' >&2
			exit 1
		fi
		activate_release "$(readlink -f "$previous_link")"
		printf '%s\n' "$(current_target)"
		;;
	*)
		usage >&2
		exit 64
		;;
esac
