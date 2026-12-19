# 012. Approved S5 purchase order creation rules

- **Status** — Approved by the contract owner. Implementation awaits merge of this decision.
- **Sprint and operation** — S5, `createPurchaseOrder`, `POST /api/v1/purchase-orders`.
- **Contract impact** — Business rules for the existing operation. The bearer requirement, `CreatePurchaseOrderRequest`, `201 PurchaseOrderResponse`, and documented error statuses follow [OpenAPI](../../contracts/openapi/openapi.yaml). No idempotency key is required.

## Tenant permissions

Require a valid bearer session and an active `owner`, `admin`, or `finance` membership in the active vendor organization identified by the request's `organizationId`.

- Return `401` for missing or invalid bearer credentials.
- Return `404` when the organization is unknown or the caller has no active membership in it.
- Return `403` to a caller with active membership if the role is ineligible, the organization is inactive, or the organization is a type other than vendor.

## Duplicate detection and draft creation

Create the purchase order in `draft` and return the documented `201` response. Compare the purchase order number after trimming leading and trailing whitespace and without regard to case. Return `409` when the normalized number already exists in the same organization. A different organization may use the same number.

Enforce uniqueness in PostgreSQL for the organization and normalized purchase order number. Concurrent requests for the same normalized number in the same organization must create one draft at most. Use the existing correlated audit and error envelope conventions.

## Value and dates

Return `400` for malformed input under the existing request contract. Return `422` when the well-formed `orderValue` is zero or when `expectedDeliveryDate` precedes `issueDate`. Allow delivery on the issue date and allow the expected delivery date to be omitted. Preserve the contract's decimal string representation for order values.

## Implementation acceptance checks

- Validate the `201` draft response and request correlation against OpenAPI. Cover an omitted expected delivery date and delivery on the issue date.
- Cover the permitted roles, missing or invalid credentials, inactive membership, unknown and foreign organizations, and members of inactive or non-vendor organizations.
- Verify same-organization normalization and concurrent duplicate behavior. Verify that the same number can be created in a different authorized organization.
- Verify `400` for malformed input and `422` for zero value and a delivery date before issue. Verify that failed requests do not create drafts or success audit events.
- Run the existing [contract test matrix](../../contracts/governance/test-matrix.yaml) cases against NestJS in the implementation PR.

This decision covers purchase order draft creation. `acceptBid`, Monnify work, and staging promotion remain on hold.
