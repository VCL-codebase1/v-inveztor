#!/usr/bin/env bash
set -euo pipefail

origin=${1:?Usage: bash infrastructure/scripts/verify-frontend-ui.sh ORIGIN}

home="$(curl --fail --silent --show-error --retry 5 --max-time 10 "$origin/")"
if [[ "$home" != *'Capital for every stage'* ]]; then
  printf 'The deployed homepage does not match apps/frontend.\n' >&2
  exit 1
fi

login="$(curl --fail --silent --show-error --max-time 10 "$origin/login")"
if [[ "$login" != *'/images/auth/AuthEclipse.svg'* || "$login" != *'/forgot-password'* ]]; then
  printf 'The deployed sign-in page does not match apps/frontend.\n' >&2
  exit 1
fi

curl --fail --silent --show-error --max-time 10 "$origin/images/auth/AuthEclipse.svg" >/dev/null
