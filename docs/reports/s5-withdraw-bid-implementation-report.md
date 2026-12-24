# Sprint 5 implementation report for `withdrawBid`

## Scope and files

Implements `POST /api/v1/bids/{bidId}/withdraw` under Decision 008. The bids controller validates
the bid ID and returns the existing bid or error envelope. The database service applies the
tenant and state rules and commits the transition and the audit event together. The Supertest
suite and runtime coverage register record the exercised responses.

The OpenAPI source, generated artifacts, and database migrations match `dev`.

## Tenant checks and cutoff

Each request checks the caller's session and active membership. Only an active owner, admin,
or finance member of the active bid-owning investor organization can withdraw. The existing
read access of invoice owners does not authorize withdrawal. Unknown bids and bids outside the
caller's active memberships share a `404` response.

The transaction locks membership, investor organization, invoice, and bid state through the
write. It can withdraw a submitted bid on a listed or partially funded invoice. An authorized
retry returns the withdrawn bid, even after invoice closure. Competing withdrawals produce
one transition and one audit event. Audit failure rolls back the transition.

## Validation

| Commands                                                                                                        | Result | Evidence                                                                |
| --------------------------------------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------- |
| `pnpm install --frozen-lockfile`, `pnpm docker:up`, `pnpm db:migrate`, `pnpm db:migrate --test`, `pnpm db:seed` | PASS   | Pinned dependencies and isolated PostgreSQL services.                   |
| `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`                                   | PASS   | Local quality gates.                                                    |
| `pnpm test:e2e`                                                                                                 | PASS   | 100 tests including six withdrawal cases.                               |
| `pnpm openapi:lint`, `pnpm openapi:check`, `pnpm openapi:mock:check`                                            | PASS   | Three existing Redocly warnings. Generated artifacts and mock verified. |
| `node scripts/contract-gate.mjs <report> <bundle> <dev-sha> dev`                                                | PASS   | oasdiff found zero breaking changes.                                    |

The acceptance race test commits an accepted bid through PostgreSQL while the withdrawal request
waits. The `acceptBid` API is a separate Sprint 5 operation.
