# Implementation Report (V-Inveztor) — S2 invalid-state/duplicate 409 rules

- **Task / issue:** A-01 follow-up from `docs/reports/s2-s3-accuracy-security-audit.md`; rules approved via [PR #28](https://github.com/VCL-codebase1/v-inveztor/pull/28) and `docs/decisions/005-s2-invalid-state-rules.md`.
- **Sprint / operation IDs:** S2 — `createOrganization`, `updateOrganization`, `revokeMySession`, `updateOrganizationMember`, `removeOrganizationMember`.
- **Branch / PR:** `fix/s2-invalid-state-rules` → `dev` (PR opened after commit).
- **Commit SHA:** see git history (this report is committed with the implementation).
- **Agent / owner:** OpenCode agent; human review and merge retained by engineering lead.
- **Date:** 2026-12-18.

## Scope

- **In scope:** Implement the five approved `409` triggers; add a normalized-name column plus index; add Supertest `409` conformance evidence; record `409` in runtime coverage.
- **Out of scope:** OpenAPI changes, new status codes/schemas/routes/auth rules, frontend work, S3 behavior changes, PR merge.

## Contract impact

- **Impact:** `governance/runtime coverage updated` + approved behavior clarification (decision 005 / PR #28).
- **OpenAPI / governance files changed:** `contracts/governance/runtime-coverage.json` only (added `409` to five operations). OpenAPI, endpoint register, approved endpoints, and test matrix are byte-identical to `origin/dev`.
- **Notes:** `409` was already documented for all five operations with the standard `ErrorResponse` envelope and generic `CONFLICT` code. No auth, schema, or route change. The repeated-revoke case intentionally changes from `404` to `409` for a session the caller owns; this was disclosed and approved in decision 005.

## Files changed

- `apps/api/src/database/database.service.ts` — added `normalizeOrganizationName`, a tenant-scoped `hasVisibleOrganizationNameConflict` helper, normalized-name writes on create/update, and a `conflict` result for an already-revoked own session.
- `apps/api/src/modules/users/sessions.controller.ts` — map the `conflict` result to `ConflictException` (409).
- `apps/api/test/api.e2e.ts` — seven new `expectContractResponse` assertions covering the five `409` paths; updated the S3 `seedOrg` insert for the new column.
- `contracts/governance/runtime-coverage.json` — added `409` for the five S2 operations.
- `database/migrations/20261218000100_add_organization_name_normalization.sql` — new normalized column, backfill, and index.
- `docs/reports/s2-invalid-state-rules-implementation-report.md` — this report.

## Database / migration impact

- **Migration:** `20261218000100_add_organization_name_normalization.sql`.
- **Backward/rollback notes:** Down migration drops the index and column. The backfill uses the same normalization as the application for ASCII names. Applied successfully to the isolated `_test` database. Main-database migration is blocked locally (no listener on configured port); CI applies migrations to a fresh database. All `organizations` insert sites were updated; no seed script inserts into that table.

## Security / tenancy / privacy checks

- **Auth/authz:** Name-conflict checks are scoped to organizations where the caller has an active membership, so cross-tenant name existence is not disclosed. Repeated-revoke conflicts require the target session to belong to the caller; foreign, unknown, and expired sessions still return `404`.
- **Input validation:** Existing UUID and request-body validation is unchanged; normalization is comparison-only and never returned by the API.
- **Sensitive data/logging/secrets:** No normalized names or token digests are logged. Error bodies use the generic `CONFLICT` envelope with no resource details. No secrets were printed or committed.
- **Abuse/rate-limit considerations:** Existing `AccessSessionRateGuard` is preserved. The conflict check runs inside the same transaction that takes a `FOR UPDATE` lock on the caller's user row, serializing concurrent same-user create/update requests and preventing a race past the check.

## Validation evidence

Use only `PASS`, `FAIL`, `BLOCKED`, `NOT RUN`, `NOT APPLICABLE`.

| Check                  | Command                   | Result  | Evidence / notes                                                                                                                                                               |
| ---------------------- | ------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Docker/DB up           | `pnpm docker:up`          | BLOCKED | Main `postgres` cannot bind `127.0.0.1:5433` (unrelated container holds it); configured `.env` port `5435` has no listener. `postgres-test` on `5434` is healthy and was used. |
| DB migrate             | `pnpm db:migrate`         | BLOCKED | `ECONNREFUSED 127.0.0.1:5435` — same local main-DB limitation; enforced by CI on a fresh database.                                                                             |
| DB seed                | `pnpm db:seed`            | BLOCKED | Depends on the unavailable local main database; not needed for this change (no seed inserts into `organizations`).                                                             |
| Test DB migrate        | `pnpm db:migrate --test`  | PASS    | New migration applied to isolated `_test` database.                                                                                                                            |
| Format                 | `pnpm format:check`       | PASS    | All matched files use Prettier style.                                                                                                                                          |
| Lint                   | `pnpm lint`               | PASS    | ESLint clean across API and web.                                                                                                                                               |
| Typecheck              | `pnpm typecheck`          | PASS    | All 7 packages typecheck.                                                                                                                                                      |
| Unit/integration tests | `pnpm test`               | PASS    | 2/2 unit tests; contract-preservation checks pass.                                                                                                                             |
| E2E tests              | `pnpm test:e2e`           | PASS    | 74/74 tests; 185 `expectContractResponse` assertions (was 178); exact runtime-coverage verification passes.                                                                    |
| Build                  | `pnpm build`              | PASS    | API and web production builds succeed.                                                                                                                                         |
| OpenAPI lint           | `pnpm openapi:lint`       | PASS    | Valid spec; 3 pre-existing unused-component warnings.                                                                                                                          |
| OpenAPI check          | `pnpm openapi:check`      | PASS    | No generated-artifact drift.                                                                                                                                                   |
| OpenAPI mock check     | `pnpm openapi:mock:check` | PASS    | Arazzo workflow passes.                                                                                                                                                        |
| OpenAPI diff           | `pnpm openapi:diff`       | BLOCKED | Local `oasdiff` binary not installed (`ENOENT`); CI enforces this. Spec is byte-identical to `origin/dev`, so no structural diff exists.                                       |
| Traceability audit     | `audit-trace.cjs`         | PASS    | 0 findings; 72/72 artifacts consistent; 29/29 implemented operations aligned; all five `invalid_state_or_duplicate_returns_documented_4xx` matrix cases now evidenced.         |

## Risks / follow-ups

- Backfilling a new column can lock the table during migration; the table is pre-release and small, but re-check before a large-data deployment.
- Clients that treated a repeated revoke of an own session as `404` will now receive `409`; this behavior change was approved in decision 005.
- Locally blocked gates (main DB migration/seed, `oasdiff`) are enforced by CI; PR must be green before merge.
- No deployment or merge is performed by the agent.

## Handoff

- **Ready for review:** yes.
- **Blocked by:** CI completion and human approval; no code-level blockers. PR left open for human merge control.
