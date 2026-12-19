# 017. Approved S5 purchase order document attachment rules

- **Status** — Approved by the contract owner. Implementation awaits merge of this decision.
- **Sprint and operation** — S5, `attachPurchaseOrderDocument`, `POST /api/v1/purchase-orders/{purchaseOrderId}/documents`.
- **Contract impact** — Business rules for the existing operation. The bearer requirement, path and request schemas, `201 DocumentReferenceResponse`, and documented errors follow [OpenAPI](../../contracts/openapi/openapi.yaml).
- **Related decisions** — [015. Purchase order updates](015-s5-update-purchase-order-rules.md) and [016. Purchase order submission](016-s5-submit-purchase-order-rules.md).

## Tenant permissions

Require a valid bearer session and active `owner`, `admin`, or `finance` membership in the active vendor organization that owns the order. Return the same `404` for an unknown order and an order outside the caller's active membership. Return `403` to an active member whose role is ineligible or whose organization is inactive or a type other than vendor.

## Document eligibility

Accept a previously uploaded document with the contracted `documentId` and `documentType`. The document must belong to the order's owning organization or be a personal document belonging to the caller. Return the same `404` for an unknown or inaccessible document. Documents belonging to another organization are inaccessible even when uploaded by the caller.

The document must be `available`. Return `422` for an accessible document in any other status. Apply the existing bearer and malformed input responses.

## Draft state, duplicates, and audit

Lock the purchase order row using the same lock as submission and updates. Return `409` when the order is outside `draft` or the document is already linked to that order. Enforce uniqueness on the order and document pair so concurrent duplicate requests create at most one link.

Commit the link and its correlated success audit event in the same transaction. Return `201` with the documented document reference and request correlation. The response uses the documented metadata fields, and the audit event omits document content and upload credentials.

## Implementation acceptance checks

- Validate the `201` response and request correlation against OpenAPI with both eligible organization documents and personal documents.
- Cover missing or invalid credentials, editor roles, inaccessible orders, inactive memberships and organizations, and non-vendor organizations.
- Verify tenant-safe `404` responses for unknown and foreign documents, including foreign organization documents uploaded by the caller. Verify `422` for accessible unavailable documents.
- Verify `409` for non-draft orders and duplicate links, including concurrent duplicates and a request that waits behind a committed submission.
- Verify atomic audit and link writes and run the [contract test matrix](../../contracts/governance/test-matrix.yaml) cases in the implementation PR.

`acceptBid`, Monnify work, and staging promotion remain on hold.
