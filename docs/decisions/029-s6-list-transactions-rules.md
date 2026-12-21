# 029. Approved S6 transaction listing rules

- **Status** — Approved by the contract owner. Implementation awaits merge of this decision.
- **Sprint and operation** — S6, sequence 10, `listTransactions`, `GET /api/v1/transactions`.
- **Contract impact** — Clarifies source, visibility, filtering, and pagination for the existing bearer-protected operation. Use the query parameters, `200 TransactionListResponse`, and documented errors in [OpenAPI](../../contracts/openapi/openapi.yaml).

## Transaction source

Read from a dedicated PostgreSQL transaction read model. Each record has an explicit owning organization and stores the fields needed for the contracted `Transaction` projection. Return only the fields in that projection.

Sprint 6 authorizes the read path and synthetic fixtures for tests only. An eligible caller receives an empty list until a separately approved writer records real transactions. Bids, commitment instructions, and audit events are outside the transaction source. Under [Decision 028](028-s6-get-investment-commitment-rules.md), current commitments remain `initiated` with `transactionId: null`.

The read model supplies transaction history. The PostgreSQL ledger in [Decision 010](010-s5-reservation-ledger-and-holds.md) governs allocatable investor cash. Transaction writers, provider ingestion, ledger postings, and commitment linkage require separate approval.

## Tenant visibility

Require a valid bearer session and apply the existing account eligibility policy. Include transactions from every active vendor or investor organization where the caller has an active `owner`, `admin`, or `finance` membership. Exclude all other organizations and recheck current access before selecting every page. Access for `member`, `viewer`, corporate/payer, and cross-tenant operations requires separate approval.

Return `401` for missing or invalid credentials and `403` for an authenticated caller without eligible access. An eligible caller with no visible matches receives `200` with an empty `transactions` array.

## Filters and pagination

Accept only `status`, `cursor`, and `limit`. When present, match `status` exactly against `pending`, `processing`, `succeeded`, `failed`, `reversed`, or `requires_action`. Without a status filter, include all visible states. Return `400` for an unknown status, repeated query parameters, an unsupported filter, or invalid pagination input.

Use a default limit of 20 and accept integers from 1 through 100. Sort by creation time descending at database precision, then transaction UUID descending. Use an opaque continuation cursor bound to the caller, operation, and current status filter. Return `400` for an invalid cursor or one issued for another caller, operation, or filter. Return the contracted page metadata with `hasMore: false` and `nextCursor: null` on the final page.

## Implementation acceptance checks

- Verify the contracted response and request correlation using synthetic fixtures, including all six statuses and an empty read model.
- Cover the three approved roles across both organization types, multi-organization listing, ineligible roles and organizations, tenant isolation, and revoked access between pages.
- Cover exact status matching, invalid and repeated query inputs, default and maximum page sizes, timestamp precision, UUID tie-breaking, cursor binding, and final-page metadata.
- Verify that existing bids, commitments, and audit events produce no transaction history entries. Run the [contract test matrix](../../contracts/governance/test-matrix.yaml) against NestJS in the implementation PR.

`acceptBid`, Monnify, live funding, and staging promotion remain on hold.
