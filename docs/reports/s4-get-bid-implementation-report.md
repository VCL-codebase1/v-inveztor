# Sprint 4 implementation report for `getBid`

## Scope

Implements `GET /api/v1/bids/{bidId}` under decisions 006 and 007. Active members of the investor
organization that owns the bid or the organization that owns the invoice can read the bid.
Unknown and inaccessible bids both return `404`. The endpoint returns the current bid status in
the approved response envelope.

## Files and impact

- The new bids controller validates the UUID, applies the existing access-session rate limit,
  and maps the service result to the approved response envelope and errors. The invoices module
  registers the controller.
- The database service uses the existing session check and bid serializer. The same SQL statement
  checks active organization membership and reads the bid. It selects only response fields.
- Supertest and the runtime coverage register record the exercised responses.

The OpenAPI source, generated artifacts, and database migrations are unchanged. This is a
read-only operation. Tests cover verified bid details, read-only membership roles, revoked access,
unrelated investors, invalid accounts and sessions, and rate limiting.

## Validation

| Commands                                                                                                        | Result | Evidence                                                                |
| --------------------------------------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------- |
| `pnpm install --frozen-lockfile`, `pnpm docker:up`, `pnpm db:migrate`, `pnpm db:migrate --test`, `pnpm db:seed` | PASS   | Pinned packages and isolated PostgreSQL services.                       |
| `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`                                   | PASS   | Local quality checks.                                                   |
| `pnpm test:e2e`                                                                                                 | PASS   | 94 tests, including three new checks for bid lookup.                    |
| `pnpm openapi:lint`, `pnpm openapi:check`, `pnpm openapi:mock:check`                                            | PASS   | Three existing Redocly warnings. Generated artifacts and mock verified. |
| `node scripts/contract-gate.mjs <report> <bundle> <dev-sha> dev`                                                | PASS   | oasdiff found zero breaking changes against dev.                        |
