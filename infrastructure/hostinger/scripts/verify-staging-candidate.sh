#!/usr/bin/env bash
set -euo pipefail

candidate=${1:-}
if [[ ! "$candidate" =~ ^[0-9a-f]{40}$ ]]; then
  printf 'Provide a full lowercase Git commit SHA.\n' >&2
  exit 1
fi
if ! git merge-base --is-ancestor "$candidate" "${GITHUB_SHA:?Missing workflow commit}"; then
  printf 'The candidate must belong to the dev history at dispatch.\n' >&2
  exit 1
fi

run_id="$(gh api --method GET "repos/${GITHUB_REPOSITORY:?Missing repository}/actions/workflows/ci.yml/runs" \
  -f event=push -f branch=dev -f head_sha="$candidate" -F per_page=1 \
  --jq '.workflow_runs[0] | select(.status == "completed" and .conclusion == "success") | .id')"
if [[ -z "$run_id" ]]; then
  printf 'The exact candidate needs a successful CI run on a push to dev.\n' >&2
  exit 1
fi

gh api "repos/$GITHUB_REPOSITORY/actions/runs/$run_id/jobs" | jq -e '
  [.jobs[] | select(.conclusion == "success") | .name] as $jobs
  | ["contract", "dependency-audit", "integration-and-containers", "quality"]
  | all(. as $name | $jobs | index($name) != null)
' >/dev/null

printf 'Verified dev CI run %s for %s.\n' "$run_id" "$candidate"
