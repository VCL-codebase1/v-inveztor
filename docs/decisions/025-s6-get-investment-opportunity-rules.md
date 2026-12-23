# 025. Approved S6 investment opportunity detail rules

- **Status** — Approved by the contract owner. Implementation awaits merge of this decision.
- **Sprint and operation** — S6, `getInvestmentOpportunity`, `GET /api/v1/investment-opportunities/{opportunityId}`.
- **Contract impact** — Visibility and disclosure rules for the existing operation. Bearer authentication, the UUID path parameter, `200 InvestmentOpportunityResponse`, and documented errors follow [OpenAPI](../../contracts/openapi/openapi.yaml).
- **Related decision** — [024. Investment opportunity listing](024-s6-list-investment-opportunities-rules.md) governs the shared marketplace audience and publication cutoff.

## Marketplace visibility

Use the same PostgreSQL read model and publication cutoff as the opportunity list. Check access on each request. The caller must have a valid bearer session and active `owner`, `admin`, `finance`, `member`, or `viewer` membership in at least one active investor organization. Publications are visible marketplace-wide to that audience.

Return `200` only for an explicitly published opportunity whose current status is `published` and whose `closesAt` is strictly later than the server's current time. Return the same `404` to an eligible caller for an unknown, unpublished, fully committed, closed, cancelled, or expired opportunity, including one whose closing time equals the current time.

Use `400` for a malformed opportunity ID, `401` for missing or invalid credentials, and `403` for an authenticated caller without eligible membership. Apply the existing session and account eligibility policy. An ineligible caller's response must not reveal whether the opportunity exists.

## Disclosure and response

Return the same approved opportunity projection as the list, including `sourceResourceId`, `targetAmount`, and `committedAmount`. Access to the underlying vendor record and its documents remains governed by its own permissions.

Use the stored `disclosureVersion` as the sole disclosure field. Full disclosure text requires an approved OpenAPI change. The stored `committedAmount` represents commitment progress. Settlement status is outside this response.

## Implementation acceptance checks

- Verify the documented response and request correlation for all five read roles and eligible callers from different investor organizations.
- Verify the shared publication cutoff and identical `404` responses for unknown and inaccessible opportunities.
- Verify invalid UUIDs, invalid sessions, ineligible membership, and membership revocation.
- Verify the contracted fields, including the stored `disclosureVersion` and `sourceResourceId`. Run the [contract test matrix](../../contracts/governance/test-matrix.yaml) cases against NestJS in the implementation PR.

`acceptBid`, Monnify work, and staging promotion remain on hold.
