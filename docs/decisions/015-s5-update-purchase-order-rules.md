# 015. Approved S5 purchase order update rules

- **Status** — Approved by the contract owner. Implementation awaits merge of this decision.
- **Sprint and operation** — S5, `updatePurchaseOrder`, `PATCH /api/v1/purchase-orders/{purchaseOrderId}`.
- **Contract impact** — Business rules for the existing operation. The bearer requirement, UUID path parameter, `UpdatePurchaseOrderRequest`, `200 PurchaseOrderResponse`, and documented errors follow [OpenAPI](../../contracts/openapi/openapi.yaml).
- **Related decisions** — [012. Purchase order creation](012-s5-create-purchase-order-rules.md) and [014. Purchase order details](014-s5-get-purchase-order-rules.md).

## Tenant permissions

Only active `owner`, `admin`, or `finance` members of the active vendor organization that owns the order may edit it. Use the existing bearer session rules. Return `404` for an unknown order or when the caller has no active membership in its owning organization. Return `403` to an active member whose role is ineligible or whose organization is inactive or a type other than vendor.

## Draft state and patch validation

Return `409` if the order is outside `draft`. Check the current state under a database row lock so an update cannot succeed after a concurrent submission commits.

The only editable fields are `supplierName`, `buyerName`, `expectedDeliveryDate`, and `description`. Preserve omitted fields. Return `400` for a malformed UUID, an empty patch, an unsupported field, an explicit `null`, or a malformed field value. Return `422` for a well-formed `expectedDeliveryDate` before the stored `issueDate`. Allow delivery on the issue date.

## Success and audit

Return `200` with the updated purchase order and the request correlation ID in the existing response envelope. Commit the update and its correlated success audit event in the same transaction.

## Implementation acceptance checks

- Validate the `200` response and request correlation against OpenAPI. Cover a partial update, unchanged omitted fields, and the approved vendor roles.
- Exercise the bearer response, role and organization restrictions, and identical `404` outcomes for unknown orders and orders outside active membership.
- Verify `400` and `422` for the approved invalid payload and date cases. Confirm that a submitted order and an update waiting behind a committed submission both return `409`.
- Verify that the audit event and update are atomic and rejected requests create no success audit event.
- Run the [contract test matrix](../../contracts/governance/test-matrix.yaml) cases against NestJS in the implementation PR.

`acceptBid`, Monnify work, and staging promotion remain on hold.
