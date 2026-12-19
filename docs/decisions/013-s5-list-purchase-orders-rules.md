# 013. Approved S5 purchase order listing rules

- **Status** — Approved by the contract owner. Implementation awaits merge of this decision.
- **Sprint and operation** — S5, `listPurchaseOrders`, `GET /api/v1/purchase-orders`.
- **Contract impact** — Behavior clarification for the existing bearer-protected operation. The approved query parameters, `200 PurchaseOrderListResponse`, and documented errors follow [OpenAPI](../../contracts/openapi/openapi.yaml).
- **Related decision** — [012. Purchase order creation rules](012-s5-create-purchase-order-rules.md) governs creation.

## Tenant visibility

A caller may list purchase orders belonging to active vendor organizations where the caller has an active `owner`, `admin`, `finance`, `member`, or `viewer` membership. Apply visibility across all eligible organizations and recheck it on every page.

Return `401` for missing or invalid bearer credentials. Return `403` when the authenticated caller has no eligible membership. An eligible caller with no matching orders receives the documented `200` response with an empty `purchaseOrders` array. Exclude orders belonging to organizations outside the caller's eligible scope.

## Filters and pagination

Accept `status`, `cursor`, and `limit` as the only query parameters. If supplied, `status` must exactly match a value of the existing `PurchaseOrder.status` enum. Return `400` for an unknown status, an unsupported query parameter, or invalid pagination input. The default limit is 20. The allowed range is 1 to 100.

Sort by creation time descending and purchase order ID descending as the stable tie-breaker. Return an opaque cursor bound to the authenticated caller and the current status filter. A cursor for another caller or status filter returns `400`. A cursor conveys no authorization. Apply current tenant visibility before taking each page and return pagination metadata using the existing `Page` schema.

## Implementation acceptance checks

- Validate the `200` list and correlation ID against OpenAPI. Cover all eligible roles, multiple eligible organizations, and an eligible caller with no matches.
- Cover missing and invalid credentials, a caller without an eligible membership, and exclusion of other tenants, suspended memberships, inactive organizations, and non-vendor organizations.
- Cover status filtering, invalid query inputs, default and maximum limits, and stable ordering when creation times match.
- Cover cursor use by a different caller, cursor use with a different status filter, and membership loss between pages.
- Run the [contract test matrix](../../contracts/governance/test-matrix.yaml) cases against NestJS in the implementation PR.

`acceptBid`, Monnify work, and staging promotion remain on hold.
