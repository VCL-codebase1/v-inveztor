#!/usr/bin/env bash
set -euo pipefail

compose=(docker compose -f docker-compose.yml -f infrastructure/docker/compose.apps.yml)
"${compose[@]}" config --quiet
"${compose[@]}" up --build -d --wait api web frontend
curl --fail --silent --show-error http://127.0.0.1:3001/api/v1/health
curl --fail --silent --show-error http://127.0.0.1:3001/api/v1/health/ready
page="$(curl --fail --silent --show-error http://127.0.0.1:3000/)"
[[ "$page" == *'API connected'* ]]
bash infrastructure/scripts/verify-frontend-ui.sh http://127.0.0.1:3002
