#!/bin/bash
set -euo pipefail
umask 022

candidate=${1:-}
if [[ $# != 1 || ! "$candidate" =~ ^[0-9a-f]{40}$ ]]; then
  printf 'Expected exactly one lowercase 40-character commit SHA.\n' >&2
  exit 1
fi

state=/var/lib/inveztor-staging
compose_file=/etc/inveztor/staging-stack/compose.yaml
env_file=/etc/inveztor/staging.env
repo_url=https://github.com/VCL-codebase1/v-inveztor.git

test -r "$compose_file" && test -r "$env_file"
install -d -m 0700 "$state"
exec 9>"$state/deploy.lock"
flock -n 9 || { printf 'A staging deployment is already in progress.\n' >&2; exit 1; }

if [[ ! -d "$state/source.git" ]]; then
  git init --bare "$state/source.git"
fi
git --git-dir="$state/source.git" fetch --no-tags "$repo_url" refs/heads/staging:refs/heads/staging
if [[ "$candidate" != "$(git --git-dir="$state/source.git" rev-parse refs/heads/staging)" ]]; then
  printf 'The candidate must be the current staging branch tip.\n' >&2
  exit 1
fi

build_context="$(mktemp -d "$state/build.XXXXXX")"
trap 'rm -rf -- "$build_context"' EXIT
git --git-dir="$state/source.git" archive "$candidate" | tar -xf - -C "$build_context"
export STAGING_SOURCE="$build_context" STAGING_RELEASE="$candidate"
compose=(docker compose --parallel 1 --env-file "$env_file" -f "$compose_file")

# Build the candidate before replacing any running application containers.
"${compose[@]}" config --quiet
"${compose[@]}" build migrate api web
"${compose[@]}" up --detach --no-build --wait --wait-timeout 180
curl --fail --silent --show-error --max-time 10 http://127.0.0.1:3041/api/v1/health/ready >/dev/null
curl --fail --silent --show-error --max-time 10 http://127.0.0.1:3040/ >/dev/null
printf '%s\n' "$candidate" >"$state/current-revision"
"${compose[@]}" images web api
