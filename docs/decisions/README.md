# Architecture decisions

## 001. Workspace and runtime

Use pnpm workspaces and Turborepo with Next.js and a NestJS modular monolith. The task explicitly pins the Node 24 LTS line, which takes precedence over the proposed Node 26 entry in engineering reference VCT-VINV-ENG-ARCH-001. Use exact Node, pnpm and direct dependency versions. Disable Next.js-managed agent files and experimental agent upgrade reminders so dependency changes follow the repository review process. Use TypeScript 5.9 across the workspace for the generator and lint toolchains' supported intersection. The API's TypeScript Node20 module mode preserves Nest decorator metadata and lets the pinned Node 24 runtime load the selected ESM dependencies. Jest requires Node's experimental VM modules flag to load the ESM dependencies in its test sandbox. The flag is confined to the two Jest scripts.

Keep the current one-process API and PostgreSQL runtime. Document prospective domain modules and package areas until they have a concrete implementation. Worker, Valkey/Redis, object-storage and monitoring proposals apply to later slices with operational needs.

## 002. SQL persistence

The architecture reference names PostgreSQL 18, `pg`, Kysely and node-pg-migrate. Follow that choice. The reference mentions a companion physical schema that was absent from the supplied files. Create a technical metadata table and defer product tables to reviewed data-model decisions.

## 003. Contract format and client

Both archives have SHA-256 `60a907fa14f98db69e61f8b09b3e4581b67868639ede1a702a2907daade7e122`. The shipped source and shipped baseline were byte-identical. Retain the original OpenAPI 3.0.3 YAML as the release baseline. The active YAML changes the version marker to 3.1.1 and expresses 28 nullable types as JSON Schema unions with `null`. Existing enum constraints are preserved. No approved operation, security requirement, error response, or operation ID changes. Keep the supplied inline structure to make the migration reviewable.

Use the pack's openapi-typescript generator with a small openapi-fetch adapter. This follows the supplied contract pack's generator. The architecture's proposed Orval stack and client-side query providers are deferred.

## 004. Source authority and CTO review

The task defines current work. The architecture PDF is a proposed engineering reference. The MRD/BRD/PRD draft informs invoice and purchase order boundaries. The machine-readable supplied contract controls paths and schemas, including the approved health routes under `/api/v1`. The broader endpoint examples and product proposals in the reference documents are inputs for future review.

CTO review covers the OpenAPI format migration and generator choice, GitHub ownership and branch rules, future ingress for health probes, and production architecture. Management, Product and Legal/Compliance, Finance, and Risk retain the sign-offs recorded in the supplied handoff. Confirm the future product scope for rent and salary financing before implementing those flows.

## Approved

- [005. S2 invalid-state and duplicate 409 rules](005-s2-invalid-state-rules.md) — rules approved by the contract owner; implemented in PR #29.
- [006. S4 invoice and bid business rules](006-s4-invoice-and-bid-rules.md) — rules approved by the contract owner in PR #31; backend implementation may proceed.
- [007. S4 bid tenant selection](007-s4-bid-organization-selection.md) — requires an explicit investor organization and defines the inactive-organization response. The schema change follows through the compatibility approval process.
- [008. S5 bid withdrawal rules](008-s5-bid-withdrawal-rules.md) — defines the state-based cutoff, tenant permissions, retry behavior, and audit requirements for `withdrawBid`.
- [009. S5 bid acceptance and reservation rules](009-s5-accept-bid-rules.md) — defines tenant permissions, invoice capacity, reserved funding states, and the reservation prerequisite for `acceptBid`.
- [010. S5 reservation ledger and hold lifecycle](010-s5-reservation-ledger-and-holds.md) — approves the PostgreSQL balance source and hold lifecycle, including no automatic expiry in Sprint 5. Live funding approval is pending.
- [011. S5 Monnify validation and funding confirmation](011-s5-monnify-funding-confirmation.md) — approves Monnify for validation and requires reconciled settlement before ledger credit. Live funding approval is pending.
- [012. S5 purchase order creation rules](012-s5-create-purchase-order-rules.md) — defines tenant permissions, duplicate handling, and value and date validation for `createPurchaseOrder`.
- [013. S5 purchase order listing rules](013-s5-list-purchase-orders-rules.md) — defines tenant visibility, filtering, and pagination for `listPurchaseOrders`.
- [014. S5 purchase order detail rules](014-s5-get-purchase-order-rules.md) — defines read permissions and the tenant-safe `403` and `404` cases for `getPurchaseOrder`.
- [015. S5 purchase order update rules](015-s5-update-purchase-order-rules.md) — defines editor permissions, draft-state locking, patch validation, and audit behavior for `updatePurchaseOrder`.
- [016. S5 purchase order submission rules](016-s5-submit-purchase-order-rules.md) — defines submitter permissions, draft completeness, and the audited transition to `submitted` for `submitPurchaseOrder`.
- [017. S5 purchase order document attachment rules](017-s5-attach-purchase-order-document-rules.md) — defines document eligibility, tenant isolation, draft-state locking, and audit behavior for `attachPurchaseOrderDocument`.
- [018. S5 financing application intake rules](018-s5-create-financing-application-rules.md) — defines enabled products, tenant and source eligibility, amount caps, duplicates, and audit behavior for `createFinancingApplication`.
- [019. S5 financing application listing rules](019-s5-list-financing-applications-rules.md) — defines tenant visibility, approved reader roles, status filtering, and pagination for `listFinancingApplications`.
- [020. S6 financing application detail rules](020-s6-get-financing-application-rules.md) — defines approved reader roles and tenant-safe `403` and `404` responses for `getFinancingApplication`.
- [021. S6 financing application submission rules](021-s6-submit-financing-application-rules.md) — defines submitter permissions, source and draft eligibility, and the audited transition to `submitted`.
- [022. S6 financing application withdrawal rules](022-s6-withdraw-financing-application-rules.md) — defines eligible lifecycle states, tenant permissions, authorized retries, and the audited withdrawal transition.
- [023. S6 financing product catalogue rules](023-s6-list-financing-products-rules.md) — defines enabled catalogue entries, vendor read permissions, and pagination for `listFinancingProducts`.
- [024. S6 investment opportunity listing rules](024-s6-list-investment-opportunities-rules.md) — defines publication eligibility, marketplace visibility, source ID disclosure, and pagination for `listInvestmentOpportunities`.
- [025. S6 investment opportunity detail rules](025-s6-get-investment-opportunity-rules.md) — defines the shared marketplace visibility cutoff and version-only disclosure for `getInvestmentOpportunity`.
- [026. S6 investment commitment creation rules](026-s6-create-investment-commitment-rules.md) — defines explicit investor tenant selection, disclosure acknowledgement, immediate capacity accounting, and authorized idempotent retries.
- [027. S6 investment commitment listing rules](027-s6-list-investment-commitments-rules.md) — defines organization-wide history, five reader roles, and caller-bound pagination for `listInvestmentCommitments`.
- [028. S6 investment commitment detail rules](028-s6-get-investment-commitment-rules.md) — defines detail access for the five reader roles, tenant-safe errors, and the explicit null transaction reference.
- [029. S6 transaction listing rules](029-s6-list-transactions-rules.md) — defines the read-only transaction source, vendor and investor access, status filtering, and caller-bound pagination.
