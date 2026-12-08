# Backend implementation and conformance rules

## NestJS structure
Implement the modular monolith using modules aligned to the contract domains. A suggested initial module map is:

- `health`
- `identity` / `auth`
- `users`
- `organizations`
- `verification`
- `credit`
- `invoices`
- `invoice-bids`
- `purchase-orders`
- `financing-applications`
- `investments`
- `transactions`
- `ledger`
- `notifications`
- `administration`

Modules may call application services internally. Do not create extra HTTP controllers outside the approved route allow-list.

## Global API behaviour
- Set NestJS global prefix to `api/v1`.
- Return the documented success envelope `{ success: true, data, meta: { requestId } }` for JSON success responses.
- Return the documented error envelope `{ success: false, error: { code, message, details }, meta: { requestId } }` for API errors.
- Return 204 with no response body where the contract says 204.
- Use a global validation pipe with whitelist and forbid non-whitelisted properties.
- Do not leak stack traces, SQL errors, tokens, secrets, document URLs or internal identifiers in error messages.
- Enforce authentication and authorization at endpoint and resource level; hiding UI controls is not authorization.
- Ensure `404` does not leak resources from another organization/tenant.
- Implement request ID middleware/interceptor and structured logs with sensitive-data redaction.

## Financial invariants
- Monetary values cross API boundaries as decimal strings plus ISO currency code.
- Parse amounts with a decimal library; do not use JavaScript `number` for money arithmetic.
- Every transaction command must be idempotent. Persist `(principal, operation, idempotencyKey)` and canonical request hash under a unique constraint.
- A replay with same key and same canonical payload returns the persisted first result; a replay with a different payload returns 409 `IDEMPOTENCY_KEY_REUSED`.
- Create the idempotency record, transaction, ledger postings and outbox event in one database transaction where required by the domain.
- Use PostgreSQL constraints and row locks/optimistic version checks to prevent duplicate allocation, over-commitment and race conditions.
- Double-entry ledger postings must balance per currency and transaction. Ledger entries are append-only; reverse/correct using compensating transactions.
- External payment provider callbacks must be verified, replay-protected and deduplicated before they affect internal state.
- Distinguish API command accepted, payment instruction initiated, funds received, funds allocated and settlement reconciled. Never claim settlement from a generic success response.

## Tests required per operation
1. Success path returns the exact documented status and response schema.
2. Invalid payload returns 400 with the standard error envelope.
3. Unauthenticated call returns 401 where protected.
4. Authenticated but unauthorized call returns 403 (or privacy-preserving 404 where policy requires).
5. Missing/inaccessible resource returns documented 404 behaviour.
6. Invalid state transition returns 409 or 422 as specified by domain policy.
7. Tenant/organization isolation is tested.
8. Side effects, audit event and transaction boundary are verified.
9. Idempotency/concurrency tests run for tagged financial commands.
10. Regression tests cover known bugs and every production incident affecting the route.

## Supertest conformance
Use `jest-openapi` to validate actual Supertest responses against `openapi/openapi.yaml`. Include tests for success and documented failure responses. The included health test is a starter example; each implemented controller must get route-specific e2e tests. Contract validation alone cannot prove business invariants, authorization completeness or transaction correctness.

## Operation-by-operation test matrix

Use `governance/test-matrix.yaml` as the mandatory checklist. It maps every approved operationId to success schema validation and its applicable authorization, validation, tenant isolation, state-transition, audit and idempotency tests. A route is not done until its required tests are green and linked in the PR.
