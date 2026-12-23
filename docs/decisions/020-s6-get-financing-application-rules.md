# 020. Approved S6 financing application detail rules

- **Status** — Approved by the contract owner. Implementation awaits merge of this decision.
- **Sprint and operation** — S6, `getFinancingApplication`, `GET /api/v1/financing-applications/{applicationId}`.
- **Contract impact** — Authorization clarification for the existing operation. The bearer requirement, UUID path parameter, `200 FinancingApplicationResponse`, and documented errors follow [OpenAPI](../../contracts/openapi/openapi.yaml).
- **Related decisions** — [019. Financing application listing](019-s5-list-financing-applications-rules.md) defines the approved read roles. [014. Purchase order detail](014-s5-get-purchase-order-rules.md) defines the analogous distinction between forbidden and inaccessible resources.

## Tenant access

Evaluate access against the organization's ownership of the stored application and the caller's current membership on every request. An active `owner`, `admin`, `finance`, `member`, or `viewer` in the active vendor organization that owns the application can read it in any lifecycle status.

| Status | Rule                                                                                                                                                                                         |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `200`  | The caller meets the tenant access requirements. Return the documented application fields, current lifecycle status, and request correlation.                                                |
| `400`  | The application ID is malformed.                                                                                                                                                             |
| `401`  | The bearer credential is missing or invalid under the existing session policy.                                                                                                               |
| `403`  | The caller has active membership in the owning organization, but the role is ineligible or the organization is inactive or non-vendor. Existing bearer account eligibility rules also apply. |
| `404`  | The application is unknown or the caller has no active membership in its owning organization, including a suspended membership. Use the same response for these cases.                       |

## Implementation acceptance checks

- Verify the `200` response and request correlation against OpenAPI for all five approved roles and applications in different lifecycle statuses.
- Verify `400` for a malformed UUID and `401` for missing or invalid bearer credentials.
- Verify `403` for active members of inactive or non-vendor owning organizations. Apply the existing account eligibility rules.
- Verify the same `404` for unknown applications, applications in another tenant, and applications in an organization where the caller's membership is suspended.
- Run the [contract test matrix](../../contracts/governance/test-matrix.yaml) cases against NestJS in the implementation PR.

`acceptBid` carries forward as a Sprint 5 exception. Its implementation, Monnify work, and staging promotion remain on hold.
