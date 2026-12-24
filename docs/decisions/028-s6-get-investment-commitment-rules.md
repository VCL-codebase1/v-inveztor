# 028. Approved S6 investment commitment detail rules

- **Status** — Approved by the contract owner. Implementation awaits merge of this decision.
- **Sprint and operation** — S6, sequence 9, `getInvestmentCommitment`, `GET /api/v1/investment-commitments/{commitmentId}`.
- **Contract impact** — Clarifies tenant access and transaction reference behavior for the existing bearer-protected operation. Use the UUID path parameter, `200 InvestmentCommitmentResponse`, and documented errors in [OpenAPI](../../contracts/openapi/openapi.yaml).
- **Related decisions** — [026. Investment commitment creation](026-s6-create-investment-commitment-rules.md) governs instruction storage. [027. Investment commitment listing](027-s6-list-investment-commitments-rules.md) defines the five organization-wide read roles.

## Tenant visibility

Check the stored commitment's owning investor organization and the caller's current membership on every request. Active `owner`, `admin`, `finance`, `member`, and `viewer` members of the owning active investor organization can read the commitment, including when another member created it. Opportunity publication status and closing time do not restrict commitment history. Cross-tenant operations access requires separate approval.

| Status | Rule                                                                                                                                                                              |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `200`  | The caller meets the tenant access requirements. Return the approved commitment projection and request correlation.                                                               |
| `400`  | The commitment ID is malformed.                                                                                                                                                   |
| `401`  | The bearer session is missing or invalid under existing session policy.                                                                                                           |
| `403`  | Existing account eligibility rules deny access, or the caller has active membership in the owning organization but their role or the organization's type or status is ineligible. |
| `404`  | The commitment is unknown or the caller lacks active membership in its owning organization. Use the same response for both, including after membership suspension or revocation.  |

## Transaction reference

Return the stored commitment status, currently `initiated`, and include `transactionId: null` explicitly. The current instruction model has no transaction association. A future non-null UUID must come from a persisted association under separately approved transaction rules. This read has no funding, reservation, ledger, or settlement side effects.

## Implementation acceptance checks

- Verify the documented response, correlation, and explicit null reference for all five eligible roles, including colleague-created commitments and commitments attached to closed opportunities.
- Verify malformed UUIDs, missing and invalid sessions, and account eligibility.
- Verify `403` for active members of ineligible owning organizations and identical `404` responses for unknown commitments, other tenants, and revoked or suspended memberships.
- Run the [contract test matrix](../../contracts/governance/test-matrix.yaml) against NestJS in the implementation PR.

`acceptBid`, Monnify, and staging promotion remain on hold.
