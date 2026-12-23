# 024. Approved S6 investment opportunity listing rules

- **Status** — Approved by the contract owner. Implementation awaits merge of this decision.
- **Sprint and operation** — S6, `listInvestmentOpportunities`, `GET /api/v1/investment-opportunities`.
- **Contract impact** — Publication, visibility, and pagination rules for the existing operation. Bearer authentication, query parameters, `200 InvestmentOpportunityListResponse`, and documented errors follow [OpenAPI](../../contracts/openapi/openapi.yaml).

## Publication

Read from a dedicated PostgreSQL opportunity read model. Include explicitly published records whose current status is `published` and whose `closesAt` is strictly later than the server's current time. Exclude unpublished, fully committed, closed, cancelled, and expired opportunities, including those whose closing time equals the current time.

An approved financing application or listed invoice alone does not create an opportunity listing. Provide test fixtures for published rows. When there are no published records, an eligible caller receives an empty list. The administrative publication operation and its permission, compliance, and disclosure checks remain scheduled for Sprint 8.

## Marketplace visibility

Require a valid bearer session and an active `owner`, `admin`, `finance`, `member`, or `viewer` membership in at least one active investor organization. All eligible callers can see marketplace-wide publications. Recheck current membership on every page.

Return `401` for missing or invalid bearer credentials and `403` when an authenticated caller has no eligible membership. Apply existing account eligibility rules. An eligible caller with no matching publications receives `200` with an empty `opportunities` array.

Return only the contract-approved publication fields, including `sourceResourceId`, to this audience. Visibility of the source ID grants no access to the underlying vendor record or its documents. Their own permissions continue to apply.

## Filters and pagination

Accept only `sourceType`, `cursor`, and `limit`. Match `sourceType` exactly against the existing OpenAPI enum. A valid filter with no matching publications returns an empty page. The default limit is 20 and the allowed range is 1 through 100.

Sort by `closesAt` ascending and then opportunity ID ascending. Use an opaque continuation cursor bound to the caller and the current `sourceType` filter. Reapply publication and visibility conditions before selecting each page. Return `400` for invalid query input or a cursor that is invalid or belongs to another caller or filter. Return `hasMore` and `nextCursor` in the existing `Page` response, with `nextCursor: null` on the last page.

## Implementation acceptance checks

- Verify the contracted response and request correlation. Cover all five approved roles, marketplace-wide visibility across eligible investor tenants, and the documented source ID disclosure.
- Verify publication status and the strict closing-time cutoff, including expiry between pages. Verify that source status or approval alone never creates a listing.
- Verify invalid sessions, ineligible memberships and organizations, and membership revocation between pages.
- Verify the source filter, stable ordering for equal closing times, limit validation, empty results, and cursor binding to the caller and filter.
- Run the [contract test matrix](../../contracts/governance/test-matrix.yaml) cases against NestJS in the implementation PR.

`acceptBid`, Monnify work, and staging promotion remain on hold.
