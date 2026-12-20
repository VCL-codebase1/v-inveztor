# 018. Approved S5 financing application intake rules

- **Status** — Approved by the contract owner. Implementation awaits merge of this decision.
- **Sprint and operation** — S5, `createFinancingApplication`, `POST /api/v1/financing-applications`.
- **Contract impact** — Intake rules for the existing operation. The bearer requirement, request schema, `201 FinancingApplicationResponse`, and documented errors follow [OpenAPI](../../contracts/openapi/openapi.yaml).

## Tenant permissions

Require a valid bearer session and active `owner`, `admin`, or `finance` membership in the active vendor organization identified by `organizationId`. Return the same `404` for an unknown organization and an organization outside the caller's active membership. Return `403` when the caller is an active member but has an ineligible role, or the organization is inactive or is a type other than vendor. An unknown source record or one owned by another organization also returns the same `404`.

## Enabled products and eligible sources

| Product code               | Eligible source                                | Maximum requested amount |
| -------------------------- | ---------------------------------------------- | ------------------------ |
| `invoice_discounting`      | A submitted invoice owned by the vendor        | Invoice face value       |
| `purchase_order_financing` | A submitted purchase order owned by the vendor | Purchase order value     |

Return `422` for `invoice_factoring`, `rent_financing`, and `salary_financing` until their intake rules are approved. For enabled products, require `sourceResourceId` as an intake rule and return `422` when it is omitted. The field remains optional in the OpenAPI request schema. Require a positive requested amount in the source currency, up to and including the applicable maximum. Return `422` for an accessible source in an ineligible state, a nonpositive or excessive amount, or a currency mismatch. Malformed requests follow the existing `400` response.

## Duplicates and audit

Return `409` if the source already has a nonterminal financing application, including a draft. Treat `rejected`, `withdrawn`, `completed`, and `defaulted` as terminal. Enforce this rule for concurrent creates so two competing requests cannot both open an application for the same source.

Create the application in `draft`, commit it with the correlated success audit event in the same transaction, and return the documented `201` response. This decision covers draft intake only.

## Implementation acceptance checks

- Verify each enabled product returns a contract-conformant `201` with its source, draft status, and request correlation.
- Cover malformed input, missing or invalid bearer credentials, ineligible roles or organizations, and unknown or inaccessible organizations and sources.
- Verify `422` for disabled products, missing source IDs, ineligible source states, nonpositive or excessive amounts, and currency mismatches. Verify an amount equal to the source cap is accepted.
- Verify `409` for an existing nonterminal application and concurrent duplicates, and verify each terminal state allows a new draft for an otherwise eligible source.
- Verify atomic application and audit writes, and run the [contract test matrix](../../contracts/governance/test-matrix.yaml) cases in the implementation PR.

`acceptBid`, Monnify work, and staging promotion remain on hold.
