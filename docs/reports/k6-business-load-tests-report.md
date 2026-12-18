# Implementation Report: Authenticated k6 business-load scenarios

- **Task / issue:** Close the audit limitation that the CI performance check exercised only readiness and the web homepage; cover authenticated business endpoints with contract-conformant requests.
- **Sprint / operation IDs:** Infrastructure/CI only. Related approved operations: `submitVerification`, `createCreditAssessment`.
- **Branch / PR:** `perf/k6-business-load` / pending
- **Commit SHA:** `f2fdf82` (implementation), `HEAD` (this report)
- **Agent / owner:** OpenCode agent
- **Date:** 2026-12-18

## Scope

- **In scope:** A CI-only fixture that creates ephemeral authenticated users/documents, a k6 script that submits verification submissions and queues credit assessments, and two CI steps that run the new check after the existing container smoke.
- **Out of scope:** Application code, API contracts, governance files, database migrations, frontend, and any configuration of the production image beyond the existing local smoke stack.

## Contract impact

- **Impact:** `none`
- **OpenAPI / governance files changed:** none
- **Notes (status codes/auth/schemas/error envelope):** Requests use approved paths, request fields, and bearer auth only. Checks assert `202` with `success: true` and the documented response fields. No endpoint, field, status, or error behavior was invented.

## Files changed

- `infrastructure/performance/prepare-business-fixture.mjs` (new): creates five ephemeral users with short-lived bearer sessions and four `available` verification documents each, in one transaction, and writes a `0600` fixture JSON outside the uploaded artifact directory.
- `infrastructure/performance/business.js` (new): k6 scenarios for `submitVerification` and `createCreditAssessment` at 1 req/s for 15s, with uniqueness across subjects/types/purposes and per-scenario thresholds.
- `.github/workflows/ci.yml`: fixture preparation and business k6 execution after the existing smoke check.
- `docs/reports/k6-business-load-tests-report.md` (new): this report.

## Database / migration impact

- **Migration:** `none`
- **Backward/rollback notes:** The fixture inserts rows only into the local CI database already provisioned by `pnpm db:migrate`. It uses a transaction and rolls back on failure. No application tables, migrations, or seed files are modified.

## Security / tenancy / privacy checks

- Auth/authz/resource ownership: each request uses a bearer token for a fixture user and targets that same user (`subjectType: user`, own `subjectId`), so it exercises the real ownership path without crossing tenants.
- Input validation: payloads contain only schema-approved fields; verification documents are `available` and owned by the subject.
- Sensitive data/logging/secrets: tokens are ephemeral, expire in 10 minutes, are written with mode `0600` to `$RUNNER_TEMP/k6-fixture.json`, are outside the `runner.temp/performance/` artifact path, and are never printed.
- Abuse/rate-limit considerations: ~16 requests per scenario stay below the 60-per-source access-session limit; no public registration is enabled in the production container.

## Validation evidence

Use only `PASS`, `FAIL`, `BLOCKED`, `NOT RUN`, `NOT APPLICABLE`.

| Check                  | Command                                                                          | Result  | Evidence / notes                                                                                                  |
| ---------------------- | -------------------------------------------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------- |
| Docker/DB up           | `pnpm docker:up`                                                                 | PASS    | Main and test postgres healthy locally                                                                            |
| DB migrate             | `pnpm db:migrate`                                                                | PASS    | Both S2/S3 migrations applied to the local main DB                                                                |
| DB seed                | `pnpm db:seed`                                                                   | NOT RUN | Fixture creates its own data; CI runs the standard seed before smoke                                              |
| Test DB migrate        | `pnpm db:migrate --test`                                                         | PASS    | No migrations to run (already applied)                                                                            |
| Format                 | `pnpm format:check`                                                              | PASS    | All matched files use Prettier style                                                                              |
| Lint                   | `pnpm lint`                                                                      | PASS    | 2/2 tasks successful                                                                                              |
| Typecheck              | `pnpm typecheck`                                                                 | PASS    | 3/3 tasks successful                                                                                              |
| Unit/integration tests | `pnpm test`                                                                      | PASS    | 2/2 tasks plus 2 contract tests passed                                                                            |
| E2E tests              | `pnpm test:e2e`                                                                  | PASS    | 74/74 tests                                                                                                       |
| Build                  | `pnpm build`                                                                     | PASS    | API and web builds successful                                                                                     |
| OpenAPI lint           | `pnpm openapi:lint`                                                              | PASS    | Valid; 3 pre-existing unused-component warnings                                                                   |
| OpenAPI check          | `pnpm openapi:check`                                                             | PASS    | 72 operations across 9 sprints                                                                                    |
| OpenAPI mock check     | `pnpm openapi:mock:check`                                                        | PASS    | Mock workflow passed                                                                                              |
| OpenAPI diff           | `pnpm openapi:diff`                                                              | NOT RUN | `oasdiff` not installed locally; unchanged contract, CI gate applies                                              |
| Container smoke        | `bash infrastructure/scripts/container-smoke.sh`                                 | PASS    | API/web images built and health/home checks passed                                                                |
| Business fixture       | `K6_FIXTURE_PATH=… node infrastructure/performance/prepare-business-fixture.mjs` | PASS    | 5 authenticated fixtures with available documents created                                                         |
| Business k6 check      | `K6_FIXTURE_PATH=… k6 run infrastructure/performance/business.js`                | PASS    | 31/31 checks, 0 failed requests, 0 dropped iterations, p95 30.76ms overall (16 credit / 15 verification requests) |
| Mock dry run           | k6 run against a local stub API                                                  | PASS    | 32/32 checks, 0 duplicate subject/type slots, auth and request-id headers present                                 |
| PR CI                  | GitHub Actions run `50292915823`                                                 | PASS    | All four checks passed; new fixture and business k6 steps green in `integration-and-containers`                   |

CI artifact `performance/k6-business.json` records 32/32 checks passed, 16 requests per scenario, 0 dropped iterations, and p95 durations of 46.33 ms (verification), 81.15 ms (credit), and 86.39 ms overall — all below the 500 ms threshold.

## Risks / follow-ups

- The fixture provides 20 unique subject/type slots (5 users × 4 types). Raising the scenario rate or duration beyond ~20 iterations would cause deliberate `409` conflicts; expand the fixture or lower the rate if the load profile changes.
- The business check is intentionally a short CI guardrail, not a sustained soak test; longer load profiles need their own fixture sizing and thresholds.
- The fixture file is ephemeral runner-local data and is intentionally excluded from uploaded artifacts; do not reuse tokens across runs.
