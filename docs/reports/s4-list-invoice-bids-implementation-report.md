# Sprint 4 implementation report for `listInvoiceBids`

## Scope

Implements `GET /api/v1/invoices/{invoiceId}/bids` under decisions 006 and 007. Active members
of the invoice-owning organization can see all its bids. Active members of an investor
organization can see only that organization's bids on the invoice. Unknown and inaccessible
invoices both return `404`. An authorized request beyond the last page returns an empty page.

## Files and impact

- The invoices controller validates the invoice UUID, cursor, and page limit and returns the approved
  `BidListResponse` envelope with the request ID.
- The database service applies tenant visibility before pagination in one query, then maps each bid's
  current status. The shared bid mapper preserves the original submission status when replaying
  `createInvoiceBid`.
- The Supertest suite and runtime coverage register record the exercised responses for this operation.

The OpenAPI, generated artifacts, and database migrations are unchanged. The read uses the existing
session and rate limit checks and selects only the bid fields defined in the response contract.
Pagination follows the existing offset-based pattern with deterministic ordering by creation time and
bid ID. New bids between page requests can shift subsequent offsets.

## Validation

| Commands                                                                                                        | Result | Evidence                                                                             |
| --------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------ |
| `pnpm install --frozen-lockfile`, `pnpm docker:up`, `pnpm db:migrate`, `pnpm db:migrate --test`, `pnpm db:seed` | PASS   | Isolated local PostgreSQL services and current schema.                               |
| `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`                                   | PASS   | Local quality gates.                                                                 |
| `pnpm test:e2e`                                                                                                 | PASS   | 91 tests, including bid visibility, pagination, current statuses, and authorization. |
| `pnpm openapi:lint`, `pnpm openapi:check`, `pnpm openapi:mock:check`                                            | PASS   | Three existing Redocly warnings. Generated artifacts and mock workflow verified.     |
| `node scripts/contract-gate.mjs <report> <bundle> <dev-sha> dev`                                                | PASS   | oasdiff found no breaking changes.                                                   |

`getBid` remains a separate operation.
