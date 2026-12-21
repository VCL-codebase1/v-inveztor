# 027. Approved S6 investment commitment listing rules

- **Status** — Approved by the contract owner. Implementation awaits merge of this decision.
- **Sprint and operation** — S6, sequence 8, `listInvestmentCommitments`, `GET /api/v1/investment-commitments`.
- **Contract impact** — Visibility and pagination rules for the existing bearer-protected operation. Use the query parameters, `200 InvestmentCommitmentListResponse`, and documented errors in [OpenAPI](../../contracts/openapi/openapi.yaml).
- **Related decision** — [026. Investment commitment creation](026-s6-create-investment-commitment-rules.md) governs ownership and the stored instruction.

## Tenant visibility

An eligible reader can see the commitment history of every active investor organization where they hold an active `owner`, `admin`, `finance`, `member`, or `viewer` membership. Include instructions created by other members of those organizations. Exclude inactive and non-investor organizations and organizations where the caller lacks active membership. Cross-tenant operations access requires a separate approval.

Require a valid bearer session and apply the existing account eligibility rules. Return `401` for missing or invalid credentials and `403` for an authenticated caller without an eligible membership. Return `200` with an empty `commitments` array for an eligible caller with no visible rows.

Read stored commitments and return the contract-approved projection. An opportunity's publication status or closing time does not change visibility of its commitment history. Current S6 instructions are stored as `initiated` and return `transactionId: null`.

## Query and pagination

Accept only `cursor` and `limit`. Return `400` for unsupported query parameters or invalid pagination input. The default limit is 20, with valid integer values from 1 through 100.

Sort by `createdAt` descending at database precision, then commitment ID descending. Use an opaque continuation cursor bound to the authenticated caller and this operation. Return `400` for a malformed or invalid cursor or one issued to a different caller or operation. Recheck tenant visibility before selecting every page. Use the contracted `Page` object, with `hasMore: false` and `nextCursor: null` on the final page.

## Implementation acceptance checks

- Verify the contracted response and request correlation. Cover all five read roles, colleague-created commitments, multiple eligible organizations, empty results, and commitment history after opportunity closure.
- Verify the documented authentication and authorization errors, tenant isolation, and removal of tenant access between pages.
- Verify the default and maximum limit, unsupported parameters, stable ordering at equal and sub-millisecond creation times, cursor scope and tamper rejection, and final-page metadata.
- Run the [contract test matrix](../../contracts/governance/test-matrix.yaml) against NestJS in the implementation PR.

`acceptBid`, Monnify, and staging promotion remain on hold.
