# 026. Approved S6 investment commitment creation rules

- **Status** — Approved by the contract owner. Implementation awaits merge of this decision and the approved contract change.
- **Sprint and operation** — S6, `createInvestmentCommitment`, `POST /api/v1/investment-opportunities/{opportunityId}/commitments`.
- **Related decisions** — [024. Investment opportunity listing](024-s6-list-investment-opportunities-rules.md) and [025. Investment opportunity detail](025-s6-get-investment-opportunity-rules.md) define the publication cutoff and disclosure version.

## Approved request change and tenant permissions

Add a required `investorOrganizationId` property referencing the existing `UUID` schema to `CreateInvestmentCommitmentRequest`. Keep `amount`, `currency`, and `acknowledgedDisclosureVersion` required and keep `additionalProperties: false`. The request identifies the organization that owns the commitment, including when the caller belongs to several investor organizations. Use that same ID in the stored commitment and response.

Require a valid bearer session and active `owner`, `admin`, or `finance` membership in the selected active investor organization. Apply the existing session and account eligibility policy. Use `401` for missing or invalid credentials. Use the same `404` for an unknown organization and a caller without active membership. Use `403` when an active member has an ineligible role or the selected organization has an ineligible type or status. Check tenant permissions before disclosing opportunity state. Use the documented `400` for malformed input, including malformed UUIDs or missing required fields and headers.

## Opportunity eligibility and capacity

For a new instruction, use the same marketplace-wide eligibility cutoff as the opportunity list and detail. Require explicit publication, current status `published`, and server time strictly before `closesAt`. Return the same `404` for an unknown opportunity and any opportunity outside that cutoff, including a fully committed opportunity.

Require an exact, positive decimal amount in the opportunity currency. Return `422` for a schema-valid amount of zero or a currency mismatch. Permit one outstanding instruction per investor organization per opportunity. Return `409` for a duplicate new instruction or an amount exceeding the remaining capacity of an otherwise eligible opportunity.

Return `201 InvestmentCommitmentResponse` with status `initiated` and `transactionId: null`. Count the initiated amount immediately toward `committedAmount`. Calculate remaining capacity as `targetAmount - committedAmount` using exact decimal arithmetic. Transition the opportunity to `fully_committed` when the total reaches the target. Serialize concurrent writes so duplicates cannot increase the total twice and concurrent organizations cannot exceed the target.

The instruction does not move funds, create a cash hold, post to a ledger, or establish settlement. The product decision on whether the instruction is legally binding and the approved delivery of full disclosure terms remain open. See [product decisions required](../../contracts/handoff/PRODUCT_DECISIONS_REQUIRED.md).

## Disclosure and idempotency

For a new instruction, require `acknowledgedDisclosureVersion` to match the stored current version exactly. Return `409` for a stale version so the caller can reload the disclosure and reconfirm. Record the accepted version with the actor, investor organization, and request correlation.

Require an `Idempotency-Key` of 16–128 characters, scoped to the authenticated principal and `createInvestmentCommitment`. Compare the opportunity ID, selected investor organization, amount, currency, and acknowledged disclosure version. Recheck tenant authorization on every retry before returning a stored result. An authorized retry of the same command with the same key returns the original `201` even after the opportunity closes or the disclosure version changes. Reuse of the key for a different valid command returns `409`.

Commit the instruction, capacity update, disclosure acknowledgement, success audit, and idempotency result atomically. A failed write must leave no partial capacity update or success record.

## Contract compatibility and implementation evidence

Adding a required request field is structurally breaking for consumers of the currently published contract. Land a separate compatibility approval record on `dev` for the exact baseline and candidate bundle before merging the contract-only change. Regenerate the bundle and client types with that change. The existing route, authentication, response schema, and documented status codes are preserved. Follow the [contract workflow](../api/README.md#contract-changes).

In the implementation PR, run the [contract test matrix](../../contracts/governance/test-matrix.yaml) against NestJS. Cover explicit tenant selection, the `403`/`404` distinction, membership revocation on replay, the publication boundary, stale disclosure, exact decimal capacity, concurrent duplicates and competing requests at the capacity limit, atomic rollback, and original-response replay. Verify the agreed acknowledgement and audit records and the absence of a funding side effect.

`acceptBid`, Monnify, and staging promotion remain on hold.
