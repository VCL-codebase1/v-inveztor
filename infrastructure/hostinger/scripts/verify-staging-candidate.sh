#!/usr/bin/env bash
set -euo pipefail

candidate=${1:-}
if [[ ! "$candidate" =~ ^[0-9a-f]{40}$ ]]; then
  printf 'Provide a full lowercase Git commit SHA.\n' >&2
  exit 1
fi
if [[ "$candidate" != "${GITHUB_SHA:?Missing workflow commit}" ]]; then
  printf 'The candidate must be the staging revision selected by the workflow.\n' >&2
  exit 1
fi

run_id="$(gh api --method GET "repos/${GITHUB_REPOSITORY:?Missing repository}/actions/workflows/ci.yml/runs" \
  -f event=push -f branch=staging -f head_sha="$candidate" -F per_page=1 \
  --jq '.workflow_runs[0] | select(.status == "completed") | .id')"
if [[ -z "$run_id" ]]; then
  printf 'The exact candidate needs a completed CI run on a push to staging.\n' >&2
  exit 1
fi

gh api "repos/$GITHUB_REPOSITORY/actions/runs/$run_id/jobs" | jq -e '
  any(.jobs[]; .name == "deploy-staging" and .conclusion != "skipped") as $deployable
  | [.jobs[] | select(.conclusion == "success") | .name] as $jobs
  | ["contract", "dependency-audit", "integration-and-containers", "quality"]
  | all(. as $name | $jobs | index($name) != null)
    and $deployable
' >/dev/null

printf 'Verified staging CI run %s for %s.\n' "$run_id" "$candidate"
