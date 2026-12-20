# 022. Approved S6 financing application withdrawal rules

- **Status** — Approved by the contract owner. Implementation awaits merge of this decision.
- **Sprint and operation** — S6, `withdrawFinancingApplication`, `POST /api/v1/financing-applications/{applicationId}/withdraw`.
- **Contract impact** — Lifecycle and authorization rules for the existing operation. The bearer requirement, UUID path parameter, absence of a request body, `200 FinancingApplicationResponse`, and documented errors follow [OpenAPI](../../contracts/openapi/openapi.yaml). The endpoint requires no idempotency key.
- **Related decisions** — [018. Financing application intake](018-s5-create-financing-application-rules.md) and [021. Financing application submission](021-s6-submit-financing-application-rules.md).

## Eligible states

An application in `draft`, `submitted`, `under_review`, or `more_information_required` may transition to `withdrawn`. Use the application's committed state when evaluating the transition. The linked invoice or purchase order's status does not affect withdrawal eligibility.

Return `409` for `approved`, `rejected`, `funding`, `funded`, `repayment`, `completed`, or `defaulted`. Apply the retry rule below to `withdrawn`.

## Tenant permissions

Require a valid bearer session and active `owner`, `admin`, or `finance` membership in the active vendor organization that owns the application. Return `403` when the caller has an active membership but the role is ineligible, including `member` and `viewer`, or when the owning organization is inactive or non-vendor. Return the same `404` for an unknown application and an application outside the caller's active membership, including a suspended membership. Apply the existing bearer session and request validation rules.

## Retries, concurrency, and audit

Recheck authorization on every request, including retries. An authorized request for an already withdrawn application returns `200` with the current application and request correlation. It records no additional success audit event.

Serialize withdrawal and submission on the same application. If withdrawal commits first, submission returns `409`. If submission commits first, withdrawal can still succeed from `submitted`. Concurrent authorized withdrawals produce one state transition and one success audit event.

Commit the transition, updated timestamp, and request-correlated audit event atomically. Return `200` with the withdrawn application in the documented response envelope. The linked source record stays as it is. Under Decision 018, a withdrawn application stops blocking a new draft for the same source if the source still meets intake rules.

## Implementation acceptance checks

- Verify the contracted `200` response and request correlation for all four eligible states, including an application whose source has advanced beyond `submitted`.
- Verify authorized retry behavior, reauthorization after membership changes, and one success audit event across concurrent withdrawals.
- Verify `401`, `403`, and tenant-safe `404` responses, and `409` for each ineligible lifecycle state.
- Exercise both commit orders when submission and withdrawal race. Verify rollback when the audit write fails and preserve the linked source record.
- Run the [contract test matrix](../../contracts/governance/test-matrix.yaml) cases against NestJS in the implementation PR.

`acceptBid` remains a Sprint 5 exception. Its implementation, Monnify work, and staging promotion remain on hold.
