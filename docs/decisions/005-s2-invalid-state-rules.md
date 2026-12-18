# 005. Proposed S2 invalid-state and duplicate 409 rules

- **Status:** Proposed — not approved. Implementation is blocked pending contract-owner review.
- **Date:** 2026-12-18
- **Audit source:** `docs/reports/s2-s3-accuracy-security-audit.md` finding A-01.
- **Operations:** `createOrganization`, `revokeMySession`, `updateOrganization`, `updateOrganizationMember`, `removeOrganizationMember`.
- **Contract impact:** behavior clarification only. No method, path, operationId, auth, request/response schema, or new status code is proposed. `409` is already documented for all five operations.
- **Compatibility:** structural OpenAPI diff expected to be `No changes detected`. The repeated-revoke rule changes one behavior from `404` to `409`; if the contract owner treats that as breaking, a compatibility record must be approved before implementation per `docs/api/README.md`.

## Problem

The approved test matrix requires `invalid_state_or_duplicate_returns_documented_4xx` for each of the five operations. OpenAPI documents a generic `409` response, but does not define the triggering business rule. Current implementation only has an explicit `409` path for the two member-role operations. The remaining three operations have no approved trigger, so adding one would invent behavior.

This proposal supplies the missing rules for review. It does not change runtime behavior.

## Proposed rules

Normalization for organization names: trim leading/trailing whitespace, collapse internal whitespace runs to one space, and lowercase with `toLocaleLowerCase('und')`. The normalized value is used for comparison only and is never returned by the API.

| Operation                  | Proposed `409` trigger                                                                                                                                    | Rationale / tenant boundary                                                                                                        |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `createOrganization`       | The normalized `legalName` matches an existing organization where the authenticated caller is an active member.                                           | Prevents duplicate names in organizations visible to the same actor. It does not reveal whether another tenant owns the same name. |
| `updateOrganization`       | The new normalized `legalName` matches another organization where the authenticated caller is an active member, excluding the organization being updated. | Keeps duplicate detection within the caller's visible organization set and avoids cross-tenant enumeration.                        |
| `revokeMySession`          | The target session belongs to the authenticated caller and is already revoked. Unknown, expired, or foreign session IDs remain `404`.                     | A repeated revoke is a state conflict on a resource the caller owns. It does not expose another user's session state.              |
| `updateOrganizationMember` | The target member has role `owner`.                                                                                                                       | Existing implemented behavior; an owner cannot be role-changed through this operation.                                             |
| `removeOrganizationMember` | The target member has role `owner`.                                                                                                                       | Existing implemented behavior; last-owner protection remains enforced.                                                             |

`422` is not required by the test matrix for these operations and is not proposed here.

## Error behavior

- Status: `409`.
- Envelope: existing `ErrorResponse`.
- Error code: `CONFLICT`.
- Message: existing generic conflict message; no resource details, normalized names, or foreign-tenant data in the body.
- Correlation ID and audit behavior remain unchanged. Failed conflict requests do not write a success audit event.

## Approval requested

Approve or reject these rules as the approved interpretation of the already-documented `409` response for the five operation IDs.

If approved, a separate implementation PR will:

1. Add the required rules to the database/use-case layer, including transaction-safe duplicate checks for organization names.
2. Add Supertest cases for each operation and exercise `409` through `expectContractResponse`.
3. Add `409` to `contracts/governance/runtime-coverage.json` for the five operations in the same change.
4. Run all required local gates and CI checks.
5. Leave the PR open for human review; agents do not merge.

If rejected, A-01 remains blocked. The alternative is an approved test-matrix amendment marking the case not applicable for the rejected operations.

## Security and data considerations

- No new personal data, secrets, or tenant identifiers are returned.
- Duplicate checks are scoped to organizations where the caller is an active member; cross-tenant name existence remains hidden.
- Session conflict checks require ownership by the authenticated caller; foreign sessions still return `404`.
- Existing `AccessSessionRateGuard`, input validation, and error-envelope behavior are preserved.
- Implementation must use parameterized queries/Kysely patterns and must not log normalized names or token digests.

## Validation plan for the implementation PR

| Check                                                     | Expected result                                        |
| --------------------------------------------------------- | ------------------------------------------------------ |
| `pnpm test:e2e`                                           | All cases pass, including five new `409` cases.        |
| `expectRuntimeCoverage()`                                 | Exact coverage includes `409` for all five operations. |
| `expectRegisteredContractRoutes(app)`                     | Route set unchanged.                                   |
| `pnpm openapi:lint`, `openapi:check`, `openapi:diff`      | PASS; no contract drift.                               |
| `pnpm format:check`, `lint`, `typecheck`, `test`, `build` | PASS.                                                  |
| Local dependency/image checks                             | No new high/critical findings.                         |
