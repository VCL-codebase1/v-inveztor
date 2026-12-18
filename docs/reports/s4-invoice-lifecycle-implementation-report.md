# Implementation Report: S4 invoice lifecycle

- **Task / issue:** Implement the approved S4 invoice lifecycle backend operations under decision 006.
- **Sprint / operation IDs:** S4 — `createInvoice`, `listInvoices`, `getInvoice`, `updateInvoice`, `submitInvoice`.
- **Branch / PR:** `feature/s4-invoice-lifecycle` / pending
- **Commit SHA:** `f4197d8` (implementation)
- **Agent / owner:** OpenCode agent
- **Date:** 2026-12-18

## Scope

- **In scope:** A new timestamped migration for invoice/document persistence, Kysely database logic, an authenticated NestJS controller/module, conformance tests, and runtime-coverage entries for the five lifecycle operations.
- **Out of scope:** The two document operations, three bid operations, `withdrawBid`, `acceptBid`, frontend, generated contract artifacts, and any change to the approved OpenAPI document.

## Contract impact

- **Impact:** `governance/runtime coverage updated`
- **OpenAPI / governance files changed:** `contracts/governance/runtime-coverage.json` only.
- **Notes (status codes/auth/schemas/error envelope):** Requests and responses use only the approved paths, request fields, bearer auth, success schemas, and documented status codes. The success envelope, error filter, request-id correlation, and access-session rate guard are unchanged. No endpoint, field, status, or auth rule was invented.

## Files changed

- `database/migrations/20261218000200_create_invoice_tables.sql` (new): creates `invoices` and `invoice_documents` with tenant/status/amount/date constraints, duplicate-number uniqueness, and discoverability indexes. Adds a matching down migration.
- `apps/api/src/database/database.service.ts`: adds table types, date-safe invoice projections, visibility/mutation helpers, and the five lifecycle methods with transactional ownership checks and generic audit events.
- `apps/api/src/modules/invoices/invoices.controller.ts` (new): validates request bodies/query parameters and maps auth/tenant/state results to documented statuses.
- `apps/api/src/modules/invoices/invoices.module.ts` (new): registers the controller with the existing auth and database modules.
- `apps/api/src/app.module.ts`: registers `InvoicesModule`.
- `apps/api/test/api.e2e.ts`: adds Sprint 4 fixtures and conformance cases for success, authz, tenant isolation, validation, duplicate/state conflicts, investor visibility, and audit events; extends cleanup for invoice tables.
- `contracts/governance/runtime-coverage.json`: records the exact statuses exercised for the five implemented operations.
- `docs/reports/s4-invoice-lifecycle-implementation-report.md` (new): this report.

## Database / migration impact

- **Migration:** `20261218000200_create_invoice_tables.sql`
- **Backward/rollback notes:** The down migration drops `invoice_documents` before `invoices`. The migration was applied to the local main and test databases. It does not modify any already-shared migration. No seed data is required.

## Security / tenancy / privacy checks

- Auth/authz/resource ownership: all operations require a valid bearer session. Invoice mutations require active `owner`/`admin`/`finance` membership in a `vendor` organization. Reads allow active members of the owning organization and active members of `investor` organizations only for `listed`/`partially_funded` invoices. Missing membership is treated as `404` to avoid enumeration.
- Input validation: UUIDs, dates, money strings, currency codes, body fields, and the `status` query filter are checked before database access. Semantic date/amount rules return documented `422`; duplicate numbers and invalid state transitions return documented `409`.
- Sensitive data/logging/secrets: audit events store only generic action names, actor/target user IDs, request ID, and timestamp. Amounts, descriptions, document contents, and foreign-tenant identifiers are not logged.
- Abuse/rate-limit considerations: controllers reuse `AccessSessionRateGuard`; parameterized Kysely queries and transactions prevent injection and cross-tenant races.

## Validation evidence

Use only `PASS`, `FAIL`, `BLOCKED`, `NOT RUN`, `NOT APPLICABLE`.

| Check                  | Command                                                         | Result  | Evidence / notes                                           |
| ---------------------- | --------------------------------------------------------------- | ------- | ---------------------------------------------------------- |
| Docker/DB up           | existing local containers / `pnpm docker:up`                    | PASS    | Main and test postgres healthy                             |
| DB migrate             | `DATABASE_URL=... pnpm db:migrate`                              | PASS    | New invoice migration applied                              |
| DB seed                | `pnpm db:seed`                                                  | NOT RUN | E2E fixtures create their own tenant data                  |
| Test DB migrate        | `DATABASE_URL=... TEST_DATABASE_URL=... pnpm db:migrate --test` | PASS    | New invoice migration applied to test DB                   |
| Format                 | `pnpm format:check`                                             | PASS    | All matched files use Prettier style                       |
| Lint                   | `pnpm lint`                                                     | PASS    | 2/2 tasks successful                                       |
| Typecheck              | `pnpm typecheck`                                                | PASS    | 3/3 tasks successful                                       |
| Unit/integration tests | `pnpm test`                                                     | PASS    | 2/2 tasks plus 2 contract tests passed                     |
| E2E tests              | `DATABASE_URL=... TEST_DATABASE_URL=... pnpm test:e2e`          | PASS    | 77/77 tests, including 3 new S4 invoice cases              |
| Build                  | `pnpm build`                                                    | PASS    | API and web builds successful                              |
| OpenAPI lint           | `pnpm openapi:lint`                                             | PASS    | Valid; 3 pre-existing unused-component warnings            |
| OpenAPI check          | `pnpm openapi:check`                                            | PASS    | 72 operations across 9 sprints                             |
| OpenAPI mock check     | `pnpm openapi:mock:check`                                       | PASS    | Mock workflow passed                                       |
| OpenAPI diff           | `pnpm openapi:diff`                                             | BLOCKED | `oasdiff` binary is not installed locally; CI gate applies |

## Risks / follow-ups

- `submitInvoice` requires an attached `invoice` document. The endpoint to attach it is deliberately deferred to the next PR; this PR attaches the row directly in the e2e fixture so the state transition can still be tested.
- Investor visibility currently covers `listed` and `partially_funded` invoices seeded in tests because the reviewed workflow that transitions invoices into those states is outside S4.
- The remaining S4 document and bid operations are implemented in separate PRs. Runtime coverage and cleanup will be extended there.
- CI has not yet run for this branch; the local run mirrors the relevant CI gates. Confirm the PR checks are green.

## PR review follow-up

`updateInvoice`, `submitInvoice`, and the shared mutation check now read the invoice status under
an invoice row lock after organization authorization. Concurrent submissions produce one success
audit event. The accepted OpenAPI request and response schemas and runtime coverage statuses are unchanged.

Migration `20261218000300_remove_invoice_face_value_precision_limit.sql` allows the decimal range
accepted by the API and retains positive values with up to four fractional digits. The rollback to
`numeric(18,4)` requires the stored values to fit that older representation.

| Commands                                                                                             | Result | Evidence                                                                                            |
| ---------------------------------------------------------------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------- |
| `pnpm docker:up`, `pnpm db:migrate`, `pnpm db:migrate --test`                                        | PASS   | Isolated PostgreSQL services healthy. The new migration applied to both databases.                  |
| `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`                        | PASS   | Repository quality checks passed.                                                                   |
| `pnpm test:e2e`                                                                                      | PASS   | 79 tests passed, including exact decimal round-trip and concurrent submission.                      |
| `pnpm openapi:lint`, `pnpm openapi:check`, `pnpm openapi:mock:check`, `pnpm openapi:diff <dev-spec>` | PASS   | Three existing Redocly warnings. The mock workflow passed and oasdiff found no changes against dev. |
