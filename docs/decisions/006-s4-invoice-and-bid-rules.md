# 006. Proposed S4 invoice and bid business rules

- **Status:** Proposed — not approved. Backend implementation is blocked pending contract-owner review.
- **Date:** 2026-12-18
- **Sprint / operations:** S4 — `createInvoice`, `listInvoices`, `getInvoice`, `updateInvoice`, `submitInvoice`, `attachInvoiceDocument`, `listInvoiceDocuments`, `listInvoiceBids`, `createInvoiceBid`, `getBid`.
- **Contract impact:** behavior clarification only. No method, path, operationId, auth scheme, request/response schema, or new status code is proposed. `400`, `401`, `403`, `404`, `409`, `422`, `429`, and `500` are already documented for all ten operations.

## Problem

OpenAPI defines the shapes and status codes for S4, and the test matrix requires `invalid_state_or_duplicate_returns_documented_4xx`, tenant isolation, and role checks. It does not define the business triggers for those statuses. In particular, `listInvoiceBids` says the visibility policy "must be approved" and `createInvoiceBid` refers to an "eligible invoice" without defining eligibility. Implementing any of these rules would otherwise invent behavior.

This proposal supplies the missing rules for review. It changes no runtime behavior until a separate implementation PR is approved.

## Proposed shared definitions

- **Caller:** a valid access session with status `active` or `pending_verification` (the existing `sessionStatuses` rule).
- **Org membership:** an `active` row in `organization_members`. No membership means the organization/resource is treated as unknown (`404`), preserving the existing anti-enumeration pattern. Membership with an insufficient role returns `403`.
- **Vendor roles:** `owner`, `admin`, `finance` may mutate invoices. `member` and `viewer` may read only.
- **Investor org:** an organization with `type: investor`; its `owner`, `admin`, and `finance` members may place bids.
- **Discoverable invoice:** status `listed` or `partially_funded`.
- **Active bid:** status `submitted`.

## Proposed visibility policy

| Operation              | Who may see the resource                                                                                                                                   |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `listInvoices`         | Active members of the invoice-owning organization (any status), plus active members of an `investor` organization when the invoice is discoverable.        |
| `getInvoice`           | Same as `listInvoices`; otherwise `404`.                                                                                                                   |
| `listInvoiceDocuments` | Active members of the invoice-owning organization only. Document metadata never leaks to investors.                                                        |
| `listInvoiceBids`      | Active members of the invoice-owning organization (all bids) and active members of the bid-owning investor organization (their own bids) for that invoice. |
| `getBid`               | Active members of the bid-owning investor organization or the invoice-owning organization; otherwise `404`.                                                |

## Proposed validation and state rules

- `400`: malformed UUID, unknown field, missing required field, empty update body, malformed date/decimal/currency, or an unrecognized `status` query value on `listInvoices`. Accepted `status` values are exactly the `Invoice.status` enum.
- `422`: well-formed but invalid values — `dueDate` before `issueDate`, `faceValue` or `offeredAmount` not greater than zero, `discountRate` outside `0`–`100` inclusive or with more than four decimal places, `currency` not matching the invoice currency, or `maturityDate` outside the inclusive `issueDate`–`dueDate` range.
- `403`: insufficient role, or an investor org attempting to mutate a vendor invoice.
- `404`: unknown resource, or no active membership in the relevant organization.

| Operation               | Proposed `409` trigger                                                                                                                                                    |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createInvoice`         | `invoiceNumber`, trimmed and compared case-insensitively, already exists in the same organization.                                                                        |
| `updateInvoice`         | The invoice is not in `draft` status.                                                                                                                                     |
| `submitInvoice`         | The invoice is not in `draft`, or it has no attached document with `documentType: invoice`.                                                                               |
| `attachInvoiceDocument` | The invoice is not in `draft`, or that document is already attached to that invoice.                                                                                      |
| `createInvoiceBid`      | The invoice is not discoverable; the caller's investor org already has an active bid on that invoice; or the `Idempotency-Key` was already used with a different payload. |

Additional proposed behavior:

- `attachInvoiceDocument`: the document must be `available` and owned by the invoice organization or the acting user (`422` otherwise); unknown or inaccessible document IDs return `404`.
- `createInvoiceBid`: `Idempotency-Key` is required, 16–128 characters (`400` otherwise). A repeated key with the identical payload replays the original `201` response; a repeated key with a different payload returns `409`. The key is scoped to the authenticated user and operation, stored as a digest, and committed atomically with the bid and audit event.
- `submitInvoice` transitions status from `draft` to `submitted`. Later review transitions (`under_review`, `verified`, `listed`) belong to a separate approved workflow; S4 does not invent an endpoint for them. Bids may therefore be created only on invoices seeded into `listed`/`partially_funded` state in tests until that workflow is implemented.
- Successful mutations write `identity_audit_events` with generic action names and the request ID; no amounts, document contents, or foreign-tenant data are logged.

## Error behavior

Status codes and envelope remain those already documented by OpenAPI. Error code, correlation ID, and generic messages follow the existing `ErrorResponse` filter. Failed requests do not write a success audit event.

## Approval requested

Approve or reject these rules as the approved interpretation of the documented S4 behavior. If rejected, name the changes required before backend implementation starts.

If approved, separate implementation PRs will:

1. Add the migration for `invoices`, `invoice_documents`, `invoice_bids`, and idempotency records; no existing migration is edited.
2. Add DTO validation, controllers, and Kysely database logic with the role/tenant checks above.
3. Add Supertest conformance cases for all ten operations, including authz, tenant isolation, invalid input, state conflicts, and bid idempotency.
4. Update `contracts/governance/runtime-coverage.json` with the implemented statuses in the same change.
5. Run all required local gates and leave each PR open for human review; agents do not merge.

## Security and data considerations

- No new personal data, secrets, or tenant identifiers are returned by error bodies.
- Tenant checks are enforced in the database service under transaction, following `requireOrgAccess`/`currentVisibility` patterns.
- Investor visibility is limited to discoverable invoices and to bids the investor org owns; vendor document metadata remains vendor-only.
- Input validation uses parameterized queries and existing envelope behavior; idempotency stores only key and payload digests.
- Existing `AccessSessionRateGuard`, auth validation, and audit patterns are preserved.

## Validation plan for implementation PRs

| Check                                                     | Expected result                                                 |
| --------------------------------------------------------- | --------------------------------------------------------------- |
| `pnpm test:e2e`                                           | All S4 conformance cases pass, including authz and idempotency. |
| `expectRuntimeCoverage()`                                 | Exact coverage includes S4 operations and implemented statuses. |
| `expectRegisteredContractRoutes(app)`                     | Route set matches the ten approved S4 operations.               |
| `pnpm openapi:lint`, `openapi:check`, `openapi:diff`      | PASS; no contract drift.                                        |
| `pnpm format:check`, `lint`, `typecheck`, `test`, `build` | PASS.                                                           |
