#!/bin/bash
set -euo pipefail

if [[ ! "${SSH_ORIGINAL_COMMAND:-}" =~ ^deploy\ ([0-9a-f]{40})$ ]]; then
  printf 'Only a staging deployment with a full commit SHA is accepted.\n' >&2
  exit 1
fi
exec /usr/bin/sudo -n /usr/local/sbin/inveztor-deploy-staging "${BASH_REMATCH[1]}"
