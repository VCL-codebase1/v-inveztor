# 014. Approved S5 purchase order detail rules

- **Status** — Approved by the contract owner. Implementation awaits merge of this decision.
- **Sprint and operation** — S5, `getPurchaseOrder`, `GET /api/v1/purchase-orders/{purchaseOrderId}`.
- **Contract impact** — Authorization and error behavior for the existing operation. The bearer requirement, UUID path parameter, `200 PurchaseOrderResponse`, and documented error statuses follow [OpenAPI](../../contracts/openapi/openapi.yaml).
- **Related decision** — [013. Purchase order listing rules](013-s5-list-purchase-orders-rules.md) governs list visibility.

## Tenant permissions and responses

Use the purchase order's owning organization to evaluate access on each request. An active `owner`, `admin`, `finance`, `member`, or `viewer` of that active vendor organization can read the order regardless of its status.

| Status | Rule                                                                                                                                                                                                     |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `200`  | The caller has an eligible active membership in the active vendor organization that owns the order. Return the documented purchase order and request correlation.                                        |
| `400`  | The order ID is malformed.                                                                                                                                                                               |
| `401`  | Bearer authentication is missing or invalid under the existing session policy.                                                                                                                           |
| `403`  | The caller has an active membership in the owning organization, but the role is ineligible or the organization is inactive or a type other than vendor. Apply existing bearer account eligibility rules. |
| `404`  | The order is unknown or the caller has no active membership in the owning organization. Return the same error envelope for both cases.                                                                   |

## Implementation acceptance checks

- Validate the `200` response and request correlation against OpenAPI. Exercise each approved read role and confirm visibility across order statuses.
- Verify `400` for a malformed UUID and the existing bearer response for missing or invalid credentials.
- Verify `404` for unknown orders, foreign orders, and orders in organizations where the caller's membership is suspended.
- Verify `403` for an active member of an inactive or non-vendor owning organization.
- Run the [contract test matrix](../../contracts/governance/test-matrix.yaml) cases against NestJS in the implementation PR.

`acceptBid`, Monnify work, and staging promotion remain on hold.
