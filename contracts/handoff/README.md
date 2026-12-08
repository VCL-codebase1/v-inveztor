# Inveztor OpenAPI Contract Pack v1.0.0

**72 approved HTTP operations · OpenAPI 3.0.3 · NestJS + Next.js + PostgreSQL**

This handoff pack provides the authoritative API contract, machine-enforced endpoint allow-list, sprint-by-endpoint plan, Redocly/oasdiff/Jest/Prism tooling, frontend mock/type-generation example and NestJS Supertest conformance template.

## Start here
1. Read `docs/DEVELOPER_QUICKSTART.md`.
2. Read `docs/CONTRACT_GOVERNANCE.md` before creating controllers or frontend API calls.
3. Use `openapi/openapi.yaml` as the only API contract.
4. Use `docs/ENDPOINT_REGISTER.md` and `governance/sprint-plan.yaml` to create sprint tasks.
5. Read `docs/PRODUCT_DECISIONS_REQUIRED.md` before implementing financial/business rules.
6. Import `docs/ENDPOINT_REGISTER.csv` using `docs/PM_IMPORT_GUIDE.md`; create BE/FE/Design/QA subtasks from `governance/ENDPOINT_TASK_TEMPLATE.md`.
7. Use `docs/DESIGN_HANDOFF.md` for the designer's sprint outputs and acceptance.

## Key files
- `openapi/openapi.yaml` — complete API paths, schemas, security and response codes.
- `governance/approved-endpoints.json` — CI-enforced HTTP method/path/operationId allow-list.
- `governance/endpoint-register.yaml` — endpoint assignment and ordering by sprint.
- `governance/sprint-plan.yaml` — backend, frontend and product-design deliverables by sprint.
- `governance/test-matrix.yaml` — operation-by-operation backend conformance and security test requirements.
- `redocly.yaml` — lint rules.
- `scripts/check-endpoint-registry.mjs` — rejects OpenAPI/allow-list drift.
- `backend-example/test/` — NestJS Supertest conformance and runtime route allow-list templates. Copy these into the backend repo and run `test:e2e:contract`.
- `.github/workflows/api-contract.yml` — PR contract gate.

## Important qualification
This is a production-oriented contract baseline, not a claim that all business rules are finalized. Several credit, legal, KYC, auction, custody, payment, fee, settlement and regulatory decisions are intentionally left as release gates. See `docs/PRODUCT_DECISIONS_REQUIRED.md` and `docs/RELEASE_GATES.md`. Do not implement invented business rules where a decision is marked as requiring approval.

## Endpoint control
Only listed operations may be implemented. Any new operation or contract change requires a change request, product approval, CTO/API governance approval, registry update, CI pass and sprint assignment. Replace the CODEOWNERS placeholder and configure GitHub branch protection as documented.
