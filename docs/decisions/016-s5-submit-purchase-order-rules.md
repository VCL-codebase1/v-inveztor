# 016. Approved S5 purchase order submission rules

- **Status** — Approved by the contract owner. Implementation awaits merge of this decision.
- **Sprint and operation** — S5, `submitPurchaseOrder`, `POST /api/v1/purchase-orders/{purchaseOrderId}/submit`.
- **Contract impact** — Business rules for the existing operation. The bearer requirement, UUID path parameter, absence of a request body, `202 PurchaseOrderResponse`, and documented errors follow [OpenAPI](../../contracts/openapi/openapi.yaml).
- **Related decisions** — [012. Purchase order creation](012-s5-create-purchase-order-rules.md) and [015. Purchase order updates](015-s5-update-purchase-order-rules.md).

## Tenant permissions

Require a valid bearer session and active `owner`, `admin`, or `finance` membership in the active vendor organization that owns the order. Return the same `404` for an unknown order and an order outside the caller's active membership. Return `403` to an active member whose role is ineligible or whose organization is inactive or a type other than vendor. Apply the existing bearer session policy.

## Draft completeness

A complete draft has a nonblank purchase order number, supplier name, and buyer name, plus a valid issue date, positive order value, and valid currency under the existing contract. Expected delivery date and description are optional. A draft may be submitted without an attachment. Return `422` for an incomplete draft.

## Transition and audit

Accept the request with an empty body. Lock the order row before evaluating state and completeness. Transition an eligible, complete order from `draft` to `submitted`. Commit the transition and its correlated success audit event in the same transaction. Return `202` with the updated order in the existing response envelope.

Return `409` for any order outside `draft`, including a repeat submission. Concurrent submissions can produce at most one successful transition and one success audit event. Share the order row lock with draft updates so an update waiting behind a committed submission is rejected. The subsequent transition to `under_review` belongs to the review workflow.

## Implementation acceptance checks

- Verify that an authorized caller can submit a complete draft without an attachment, delivery date, or description. Validate the `202` response, `submitted` status, and request correlation against OpenAPI.
- Exercise bearer authentication, eligible and ineligible roles, inactive and non-vendor organizations, and identical `404` responses for unknown and foreign orders.
- Verify `422` for incomplete drafts and `409` for repeated, concurrent, or otherwise ineligible state transitions.
- Verify that the state change and audit event are atomic and unsuccessful requests create no success audit event.
- Run the [contract test matrix](../../contracts/governance/test-matrix.yaml) cases against NestJS in the implementation PR.

`acceptBid`, Monnify work, and staging promotion remain on hold.
