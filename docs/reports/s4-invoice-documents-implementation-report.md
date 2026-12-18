# Implementation Report: S4 invoice documents

- **Task / issue:** Implement the approved S4 invoice document operations under decision 006.
- **Sprint / operation IDs:** S4 — `attachInvoiceDocument`, `listInvoiceDocuments`.
- **Branch / PR:** `feature/s4-invoice-documents` / pending
- **Commit SHA:** `6253585` (implementation)
- **Agent / owner:** OpenCode agent
- **Date:** 2026-12-18

## Scope

- **In scope:** Kysely database logic, authenticated controller routes, conformance tests, and runtime-coverage entries for the two document operations. The invoice/document tables and constraints were added in the preceding lifecycle PR.
- **Out of scope:** The three bid operations, `withdrawBid`, `acceptBid`, frontend, generated contract artifacts, and any change to the approved OpenAPI document.

## Contract impact

- **Impact:** `governance/runtime coverage updated`
- **OpenAPI / governance files changed:** `contracts/governance/runtime-coverage.json` only.
- **Notes (status codes/auth/schemas/error envelope):** Requests and responses use only the approved paths, request fields, bearer auth, success schemas, and documented status codes. The success envelope, error filter, request-id correlation, and access-session rate guard are unchanged. No endpoint, field, status, or auth rule was invented.

## Files changed

- `apps/api/src/database/database.service.ts`: adds document-reference projection, duplicate-attachment check, available-document validation, tenant-scoped listing, pagination, and a generic audit event for successful attachment.
- `apps/api/src/modules/invoices/invoices.controller.ts`: validates attachment bodies and document-list query parameters, then maps auth/tenant/state results to documented statuses.
- `apps/api/test/api.e2e.ts`: adds two S4 document conformance cases covering success, pagination, tenant isolation, invalid input, authz, duplicate/state conflicts, unavailable documents, and audit events; uses a separate app instance so the shared connection-source rate limit does not obscure assertions.
- `contracts/governance/runtime-coverage.json`: records the exact statuses exercised for the two implemented operations.
- `docs/reports/s4-invoice-documents-implementation-report.md` (new): this report.

## Database / migration impact

- **Migration:** none in this PR; `20261218000200_create_invoice_tables.sql` from the preceding lifecycle PR already creates `invoice_documents` with a primary key of `(invoice_id, document_id)`.
- **Backward/rollback notes:** No schema change here. No seed data is required.

## Security / tenancy / privacy checks

- Auth/authz/resource ownership: all operations require a valid bearer session. Attachment requires active `owner`/`admin`/`finance` membership in the invoice-owning `vendor` organization. Listing is limited to active members of the invoice-owning organization. Missing membership is treated as `404`; suspended accounts receive `403`.
- Document access: an available document must be owned by the acting user or belong to the invoice organization; inaccessible or unknown document IDs return `404`, and unavailable documents return `422`. Document metadata never leaks to investor organizations.
- Input validation: UUIDs, allowed document types, body fields, and cursor/limit parameters are checked before database access. Duplicate attachment and non-draft attachment return documented `409`.
- Sensitive data/logging/secrets: audit events store only the generic action name, actor/target user IDs, request ID, and timestamp. File contents, amounts, and foreign-tenant identifiers are not logged.
- Abuse/rate-limit considerations: controllers reuse `AccessSessionRateGuard`; parameterized Kysely queries and transactions prevent injection and cross-tenant races.

## Validation evidence

Use only `PASS`, `FAIL`, `BLOCKED`, `NOT RUN`, `NOT APPLICABLE`.

| Check                  | Command                                                         | Result  | Evidence / notes                                           |
| ---------------------- | --------------------------------------------------------------- | ------- | ---------------------------------------------------------- |
| Docker/DB up           | `pnpm docker:up`                                                | PASS    | Main and test postgres healthy                             |
| DB migrate             | `DATABASE_URL=... pnpm db:migrate`                              | PASS    | No migrations to run; prior invoice migration present      |
| DB seed                | `pnpm db:seed`                                                  | NOT RUN | E2E fixtures create their own tenant data                  |
| Test DB migrate        | `DATABASE_URL=... TEST_DATABASE_URL=... pnpm db:migrate --test` | PASS    | No migrations to run; prior invoice migration present      |
| Format                 | `pnpm format:check`                                             | PASS    | All matched files use Prettier style                       |
| Lint                   | `pnpm lint`                                                     | PASS    | 2/2 tasks successful                                       |
| Typecheck              | `pnpm typecheck`                                                | PASS    | 3/3 tasks successful                                       |
| Unit/integration tests | `pnpm test`                                                     | PASS    | 2/2 tasks plus 2 contract tests passed                     |
| E2E tests              | `DATABASE_URL=... TEST_DATABASE_URL=... pnpm test:e2e`          | PASS    | 79/79 tests, including 2 new S4 document cases             |
| Build                  | `pnpm build`                                                    | PASS    | API and web builds successful                              |
| OpenAPI lint           | `pnpm openapi:lint`                                             | PASS    | Valid; 3 pre-existing unused-component warnings            |
| OpenAPI check          | `pnpm openapi:check`                                            | PASS    | 72 operations across 9 sprints                             |
| OpenAPI mock check     | `pnpm openapi:mock:check`                                       | PASS    | Mock workflow passed                                       |
| OpenAPI diff           | `pnpm openapi:diff`                                             | BLOCKED | `oasdiff` binary is not installed locally; CI gate applies |

## Risks / follow-ups

- The three S4 bid operations remain pending contract approval.
- `attachInvoiceDocument` currently accepts only documents already present in `verification_documents` and `available`; the upload-intent workflow is unchanged.
- CI has not yet run for this branch; the local run mirrors the relevant CI gates. Confirm the PR checks are green.

## PR review follow-up

`attachInvoiceDocument` uses the invoice row lock from PR #32. It rejects an attachment when
submission commits first. Organization-scoped documents must belong to the invoice's organization.
A personal document must belong to the acting user. `listInvoiceDocuments` continues to use the
owning organization for membership checks.

This PR adds no migration of its own and inherits the migration from PR #32. The OpenAPI and
runtime coverage statuses remain unchanged.

| Commands                                                                                             | Result | Evidence                                                                                                                           |
| ---------------------------------------------------------------------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm docker:up`, `pnpm db:migrate`, `pnpm db:migrate --test`                                        | PASS   | Isolated PostgreSQL services healthy. Both databases were already current after PR #32 validation.                                 |
| `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`                        | PASS   | Repository quality checks passed.                                                                                                  |
| `pnpm test:e2e`                                                                                      | PASS   | 83 tests passed, including cross-organization rejection, personal ownership, and an attachment waiting on a concurrent submission. |
| `pnpm openapi:lint`, `pnpm openapi:check`, `pnpm openapi:mock:check`, `pnpm openapi:diff <dev-spec>` | PASS   | Three existing Redocly warnings. The mock workflow passed and oasdiff found no changes against dev.                                |
