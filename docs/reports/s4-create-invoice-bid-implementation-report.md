# Sprint 4 implementation report for `createInvoiceBid`

## Scope

Implements `POST /api/v1/invoices/{invoiceId}/bids` against the approved OpenAPI contract and
decisions 006 and 007. The implementation records the selected investor organization from
`CreateBidRequest.organizationId`. The runtime coverage register tracks the exercised statuses
for this operation.

## Files and migration

- The invoices controller validates bid fields and the required idempotency header, then maps the
  service result into the existing response and error envelopes.
- The database service checks the caller's session, investor organization, active membership,
  role, and invoice eligibility. An active member of an inactive organization receives `403`.
  An unknown organization or a caller with no active membership receives `404`.
- Migration `20261218000400_create_invoice_bid_tables.sql` creates the bid and replay tables,
  supporting indexes, and a unique partial index for one submitted bid per investor and invoice.
  Its down migration removes both new tables and their data.
- Supertest exercises request rules, tenant isolation, idempotency, concurrent requests, rate
  limits, and transaction rollback. The OpenAPI source, generated types, and generated bundle
  match `dev`.

## Security and concurrency

The idempotency key is scoped to the authenticated user and this operation. PostgreSQL stores a
key digest, a payload digest, and the bid reference. An identical authorized replay returns the
original `201` bid data with the current request's correlation ID. A changed payload with the same
key returns `409`. The bid, replay record, and generic audit event commit together. The audit event
contains standard actor and request fields. PostgreSQL enforces the single submitted bid rule
across members of the same investor organization.

## Validation evidence

| Commands                                                                                                        | Result | Evidence                                                                                                                              |
| --------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm install --frozen-lockfile`, `pnpm docker:up`, `pnpm db:migrate`, `pnpm db:migrate --test`, `pnpm db:seed` | PASS   | Pinned dependencies, isolated PostgreSQL services, migration, and seed.                                                               |
| `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`                                   | PASS   | Local quality checks and builds completed.                                                                                            |
| `pnpm test:e2e`                                                                                                 | PASS   | 89 tests passed, including six bid cases. Verified one effect under concurrency and a successful retry after simulated audit failure. |
| `pnpm openapi:lint`, `pnpm openapi:check`, `pnpm openapi:mock:check`                                            | PASS   | Valid contract with three existing Redocly warnings, current generated artifacts, and successful mock workflow.                       |
| `node scripts/contract-gate.mjs <report-dir> <generated-bundle> <dev-sha> dev`                                  | PASS   | Real oasdiff reported zero breaking changes against `dev`.                                                                            |

## Follow-up

Test fixtures supply eligible invoices in the `listed` and `partially_funded` states while the
listing workflow awaits implementation. Bid listing and lookup are separate operations.
