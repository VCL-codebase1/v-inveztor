# 021. Approved S6 financing application submission rules

- **Status** — Approved by the contract owner. Implementation awaits merge of this decision.
- **Sprint and operation** — S6, `submitFinancingApplication`, `POST /api/v1/financing-applications/{applicationId}/submit`.
- **Contract impact** — Business rules for the existing operation. The bearer requirement, UUID path parameter, absence of a request body, `202 FinancingApplicationResponse`, and documented errors follow [OpenAPI](../../contracts/openapi/openapi.yaml).
- **Related decisions** — [018. Financing application intake](018-s5-create-financing-application-rules.md) defines the eligible products and source rules. [020. Financing application detail](020-s6-get-financing-application-rules.md) governs reads.

## Tenant permissions

Require a valid bearer session and active `owner`, `admin`, or `finance` membership in the active vendor organization that owns the stored application. Return `403` when the caller has an active membership but the role is ineligible, including `member` and `viewer`, or the organization is inactive or non-vendor. Return the same `404` for an unknown application and an application outside the caller's active membership, including a suspended membership. Apply the existing bearer session policy and request validation.

## Draft completeness and source eligibility

Require a nonblank stored purpose. For `invoice_discounting`, require a same-tenant invoice whose current status is exactly `submitted`. For `purchase_order_financing`, require a same-tenant purchase order whose current status is exactly `submitted`. A source that has progressed beyond `submitted` is ineligible.

Require a positive requested amount in the source currency. The requested amount may equal the invoice face value or purchase order value, as applicable. Return `422` for an incomplete draft, an ineligible product or source, a currency mismatch, or an amount outside the approved bounds. Tenor, metadata, and attachments are optional for submission.

## Transition, retries, and audit

Accept an empty request body. Only a `draft` may transition to `submitted`. Return `409` for any other application status, including a repeat submission. Evaluate current eligibility and serialize concurrent submissions so at most one request can change the state and record a success audit event.

Commit the transition and its request-correlated success audit event atomically. Return `202` with the updated application in the documented response envelope. The `submitted` state is the handoff to subsequent assessment and review.

## Implementation acceptance checks

- Verify the contracted `202` response, `submitted` status, and request correlation for both enabled products. Cover success without tenor, metadata, or attachments.
- Verify bearer authentication, approved submitter roles, denied reader roles, ineligible organizations, and identical `404` responses for unknown and inaccessible applications.
- Verify `422` for a blank purpose, an ineligible product or source, a source that has advanced beyond `submitted`, a currency mismatch, and a nonpositive or excessive amount. Verify an amount equal to its cap is accepted.
- Verify `409` for non-draft and repeat submissions, concurrent attempts yielding one transition and success audit event, and atomic rollback on audit failure.
- Run the [contract test matrix](../../contracts/governance/test-matrix.yaml) cases against NestJS in the implementation PR.

`acceptBid` remains a Sprint 5 exception. Its implementation, Monnify work, and staging promotion remain on hold.
