# AI-Agent-First Delivery Governance (V-Inveztor)

**Status:** Proposed baseline (adapted from VTL ANSEF-001 for V-Inveztor)  
**Goal:** Enable fast AI-agent implementation without breaking contract, security, or release discipline.

## 1. Core rule

**Approved contract + governance artifacts define what may be built.** Agents implement within approved scope; humans approve scope, contract changes, risk acceptance, and merges/releases.

## 2. Source of truth (precedence)

When sources conflict, stop and report. Do not guess.

1. Approved task/issue scope + acceptance criteria (human-approved)
2. API contract/governance (authoritative for API behavior):
   - `contracts/openapi/openapi.yaml`
   - `contracts/governance/approved-endpoints.json`
   - `contracts/governance/endpoint-register.yaml`
   - `contracts/governance/runtime-coverage.json`
   - `contracts/governance/test-matrix.yaml`
   - `contracts/governance/sprint-plan.yaml`
3. Architecture/security/deployment docs:
   - `docs/architecture/README.md`
   - `docs/security/README.md`
   - `docs/deployment/README.md`
   - `docs/database/README.md`
4. Repo workflow/config (how to run/validate):
   - `README.md`
   - `CONTRIBUTING.md`
   - `docs/api/README.md`
   - `docs/development/README.md`
   - `.github/workflows/ci.yml`
   - `package.json` scripts
5. Code implementation (must conform to higher-order sources)

## 3. Agent operating model (strict)

### Allowed

- Implement approved scoped tasks (specific sprint/operation IDs).
- Add/update tests, docs, and governance/runtime coverage required by the change.
- Propose contract changes as a separate, explicit proposal (no silent drift).

### Not allowed (without explicit human approval)

- Inventing or changing API behavior outside approved contract.
- Breaking changes, scope expansion, or unrelated refactors.
- Destructive git/file actions on unrelated work.
- Weakening tests/gates/security controls.
- Merging PRs, deploying, or self-approving exceptions.

## 4. Standard workflow (agent)

1. **Intake**
   - Confirm task, sprint, operation IDs, acceptance criteria, and target branch.
   - Inspect working tree and avoid unrelated changes.
2. **Contract check (before coding)**
   - Read OpenAPI + governance entries for assigned operation IDs.
   - Confirm request/response schemas, status codes, auth, idempotency, error behavior, and test-matrix cases.
   - If missing/conflicting: stop (blocker).
3. **Plan**
   - List files/modules to change, DB impact, tests, and validation commands.
4. **Implement**
   - Smallest compliant change; follow existing patterns.
   - Backend: DTO validation + thin controllers + service/db logic + proper auth/tenant checks.
   - Frontend: typed `@v-inveztor/api-client` usage; handle loading/error/empty states.
5. **Validate (local, evidence-based)**
   - Run required gates (section 5) and capture results.
6. **Report / PR**
   - Use PR template/report format with command evidence and contract traceability.
7. **Review / merge**
   - Human review required. Agent does not merge.

## 5. Required validation gates (local before PR for API/backend changes)

Run in repo root (or document exact working dir). Use actual command output as evidence.

- `pnpm docker:up` (when DB/e2e needed)
- `pnpm db:migrate`
- `pnpm db:seed` (when needed)
- `pnpm db:migrate --test` (when e2e needed)
- `pnpm format:check`
- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm test:e2e`
- `pnpm build`
- `pnpm openapi:lint`
- `pnpm openapi:check`
- `pnpm openapi:mock:check`
- `pnpm openapi:diff`

### Reporting rules

- Status must be one of: `PASS`, `FAIL`, `BLOCKED`, `NOT RUN`, `NOT APPLICABLE`.
- Never mark `PASS` without execution evidence.
- Local PASS does **not** mean CI/remote/staging/prod PASS.

## 6. Contract change control (V-Inveztor specific)

- No ad hoc routes. Only operations in approved governance + OpenAPI may be implemented.
- For contract changes: follow `docs/api/README.md` exactly.
- Update together (same approved change set): OpenAPI source, endpoint register/approved endpoints, test matrix/sprint plan as applicable, generated artifacts, runtime coverage/tests.
- Breaking changes require explicit approval/compatibility records per repo policy; do not bypass `contract-gate`.

## 7. Security / data / tenancy minimums

- No secrets in code, logs, docs, or commits.
- Preserve auth and tenant-boundary checks; enforce resource ownership/organization access in owning use case.
- Validate inputs at boundary (DTO/schema) and return contract-compliant errors.
- Use parameterized DB queries / existing DB service patterns.
- For security-sensitive changes, include threat/abuse cases in tests (authz bypass, invalid input, enumeration/leakage, rate/abuse path where relevant).

## 8. PR / evidence requirements

Every PR must include:

- Scope: sprint + operation IDs + what is intentionally excluded
- Contract impact: `none` or list of changed contract/governance artifacts
- Files changed and rationale
- DB migration impact and rollback/recovery note (if any)
- Security/tenancy/auth considerations
- Validation evidence table (command/result/evidence)
- Known risks/follow-ups

## 9. Definition of done

A task is done only when:

- Scope is implemented and traceable to approved operation IDs/acceptance criteria
- Contract/governance/runtime-coverage alignment is correct
- Required tests/checks pass with evidence
- CI is green (or blockers explicitly documented)
- Human reviewer/lead approves; agent does not merge/release
