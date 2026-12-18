# 007. Proposed S4 bid tenant selection

- **Status:** Proposed — awaiting contract owner approval. Do not implement bid operations until approved.
- **Date:** 2026-12-18
- **Sprint / operations:** S4 — `createInvoiceBid`; related visibility operations `listInvoiceBids` and `getBid`.
- **Depends on:** [006. Approved S4 invoice and bid business rules](006-s4-invoice-and-bid-rules.md).
- **Contract impact:** proposed schema addition to `CreateBidRequest`; no new method, path, operationId, auth scheme, response schema, or status code.

## Problem

Decision 006 says an `owner`, `admin`, or `finance` member of an `investor` organization may place a bid, and that visibility is limited to the bid-owning investor organization and the invoice-owning organization. However, `CreateBidRequest` contains no organization identifier:

```yaml
CreateBidRequest:
  properties:
    offeredAmount: Money
    currency: Currency
    discountRate: string
    maturityDate?: Date
    message?: string
```

A user may hold active eligible memberships in several investor organizations. With no organization in the request, the backend would have to choose one implicitly, which could misattribute a financial bid to the wrong tenant. This is a tenant-boundary decision, not an implementation detail, and decision 006 does not define it.

## Options considered

1. **Silently use the first eligible investor organization.** No contract change, but the selection rule is arbitrary and could assign a bid to an unintended tenant.
2. **Reject callers with zero or multiple eligible investor organizations.** No contract change, but it invents a new business rule and an error trigger not approved in decision 006.
3. **Add a required `organizationId` to `CreateBidRequest`.** The caller states the investor tenant explicitly; the backend validates membership, role, and organization type using existing `404`/`403` behavior. This is the recommended proposal.

## Proposal

Add a required UUID property to `CreateBidRequest` in `contracts/openapi/openapi.yaml`:

```yaml
CreateBidRequest:
  type: object
  properties:
    organizationId:
      $ref: '#/components/schemas/UUID'
    offeredAmount:
      $ref: '#/components/schemas/Money'
    currency:
      $ref: '#/components/schemas/Currency'
    discountRate:
      type: string
    maturityDate:
      $ref: '#/components/schemas/Date'
    message:
      type: string
      maxLength: 1000
  additionalProperties: false
  required:
    - organizationId
    - offeredAmount
    - currency
    - discountRate
```

The documented business rule becomes:

- `organizationId` must be an active `investor` organization where the caller has an active `owner`, `admin`, or `finance` membership.
- Unknown organization or no active membership returns the existing documented `404` anti-enumeration response.
- An active membership with insufficient role, or an organization that is not an `investor`, returns the existing documented `403`.
- Idempotency keys remain scoped to the authenticated user and the `createInvoiceBid` operation, as approved in decision 006. The recorded bid uses the explicitly supplied investor organization.
- `listInvoiceBids` and `getBid` visibility remain exactly as approved in decision 006.

No status codes, auth requirements, response schemas, or other request fields change.

## Compatibility impact

Adding a required property to an approved request schema is a breaking structural change for any existing client of `createInvoiceBid`. The operation has no implemented backend route, no runtime-coverage entry, and no client usage in this repository, so practical impact is limited to contract consumers. The contract owner must approve the change. If `pnpm openapi:diff` flags it as breaking, add a compatibility approval record under `contracts/governance/compatibility-approvals.json` with a plan path to this decision before the contract change merges.

## Artifacts to update after approval

- `contracts/openapi/openapi.yaml` — add `organizationId` as shown above.
- `contracts/generated/openapi.json` and `packages/contracts/generated/schema.d.ts` — regenerate with `pnpm openapi:generate`.
- `contracts/governance/endpoint-register.yaml` and `contracts/governance/test-matrix.yaml` — record the explicit investor tenant in the relevant operation notes/cases if governance checks require it.
- `docs/decisions/README.md` — move this decision to the approved list after owner approval.
- `contracts/governance/runtime-coverage.json` — add the bid operations and exercised statuses only in the implementation PR.

## Validation plan after approval

- `pnpm openapi:generate`, `pnpm openapi:lint`, `pnpm openapi:check`, `pnpm openapi:mock:check`.
- `pnpm openapi:diff` with the approved compatibility record if the gate reports a breaking change.
- Backend conformance tests must assert that a bid is stored under the supplied `organizationId`, that a foreign or unauthorized investor organization is rejected, and that idempotent replays return the original bid.

## Decision requested

Approve the explicit `organizationId` proposal so the three bid operations can be implemented contract-first. Until approval, bid implementation remains blocked.
