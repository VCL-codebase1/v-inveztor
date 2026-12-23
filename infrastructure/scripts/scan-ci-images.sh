#!/usr/bin/env bash
set -euo pipefail

report_dir="${1:?Usage: bash infrastructure/scripts/scan-ci-images.sh REPORT_DIRECTORY}"
mkdir -p "$report_dir"
compose=(docker compose -f docker-compose.yml -f infrastructure/docker/compose.apps.yml)
status=0
for service in api web frontend; do
  container="$("${compose[@]}" ps -q "$service")"
  test -n "$container"
  image="$(docker inspect --format '{{.Image}}' "$container")"
  echo "Scanning $service image $image"
  trivy image --image-src docker --scanners vuln --severity HIGH,CRITICAL --ignore-unfixed \
    --exit-code 1 --format json --output "$report_dir/$service-trivy.json" "$image" || status=1
done
exit "$status"
