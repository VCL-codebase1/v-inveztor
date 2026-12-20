# 019. Approved S5 financing application listing rules

- **Status** — Approved by the contract owner. Implementation awaits merge of this decision.
- **Sprint and operation** — S5, `listFinancingApplications`, `GET /api/v1/financing-applications`.
- **Contract impact** — Behavior clarification for the existing bearer-protected operation. The query parameters, `200 FinancingApplicationListResponse`, and documented errors follow [OpenAPI](../../contracts/openapi/openapi.yaml).
- **Related decisions** — [013. Purchase order listing](013-s5-list-purchase-orders-rules.md) defines the analogous listing policy. [018. Financing application intake](018-s5-create-financing-application-rules.md) governs creation.

## Tenant visibility

A caller can list applications from every active vendor organization where the caller has an active `owner`, `admin`, `finance`, `member`, or `viewer` membership. Exclude applications outside this scope, including applications from inactive or non-vendor organizations and organizations where the caller has no active membership.

Return `401` for missing or invalid bearer credentials and `403` when the authenticated caller has no eligible membership. An eligible caller with no matching applications receives `200` with an empty `applications` array.

## Filters and pagination

Accept `status`, `cursor`, and `limit` as the only query parameters. If supplied, `status` must exactly match a value in the existing `FinancingApplication.status` enum. Return `400` for an unknown status, an unsupported query parameter, or invalid pagination input. The default limit is 20 and the allowed range is 1 through 100.

Sort by creation time descending and application ID descending as the stable tie-breaker. Return an opaque cursor bound to the authenticated caller and the current status filter. Return `400` if the cursor belongs to another caller or status filter. Recheck current tenant visibility on each page before selecting applications. Return pagination metadata using the existing `Page` schema.

## Implementation acceptance checks

- Verify the documented `200` response and request correlation. Cover each eligible role, visibility across multiple eligible organizations, and an eligible caller with no matches.
- Verify `401` and `403` responses and tenant isolation for unrelated organizations, inactive memberships, inactive organizations, and non-vendor organizations.
- Verify exact status filtering, invalid query inputs, default and maximum limits, and stable ordering when creation times match.
- Verify that a cursor cannot be reused by another caller or with a different status filter. Verify membership loss between pages removes access immediately.
- Run the [contract test matrix](../../contracts/governance/test-matrix.yaml) cases against NestJS in the implementation PR.

`acceptBid`, Monnify work, and staging promotion remain on hold.
