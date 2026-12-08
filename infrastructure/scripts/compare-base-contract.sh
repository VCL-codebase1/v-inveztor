#!/usr/bin/env bash
set -euo pipefail

base="${1:-}"
if [[ -z "$base" || "$base" =~ ^0+$ ]]; then
  echo 'Initial revision: compatibility is checked against the imported release baseline.'
  exit 0
fi

git cat-file -e "${base}^{commit}"
if ! git cat-file -e "$base:contracts/openapi/openapi.yaml" 2>/dev/null; then
  echo 'The base revision predates the workspace contract. The release baseline still applies.'
  exit 0
fi

directory="$(mktemp -d)"
trap 'rm -rf "$directory"' EXIT
git archive "$base" contracts/openapi | tar -x -C "$directory"
pnpm openapi:diff "$directory/contracts/openapi/openapi.yaml"
