# V-Inveztor Agent Instructions (AI-Agent-First, Contract-First)

This repository uses a strictly governed, AI-agent-first implementation system. Follow this file before changing anything.

## 1. First actions (mandatory)

1. Read this file and `docs/engineering/ai-agent-governance.md`.
2. Read `docs/engineering/vtl-product-addendum.md` (product-specific source-of-truth paths and commands).
3. Inspect repo state before edits: current branch, working tree, and relevant scripts/config.
4. Identify the approved task scope, acceptance criteria, and target sprint/operation IDs.
5. Read the authoritative contract/governance inputs for the task:
   - `contracts/openapi/openapi.yaml` (authoritative API behavior)
   - `contracts/governance/approved-endpoints.json`
   - `contracts/governance/endpoint-register.yaml`
   - `contracts/governance/runtime-coverage.json`
   - `contracts/governance/test-matrix.yaml`
   - `contracts/governance/sprint-plan.yaml` (when planning sprint work)
   - `docs/api/README.md` (contract workflow)

Do not overwrite, discard, reset, stash, or rebase unrelated user changes without explicit authorization. Treat unfamiliar files/changes as potential user work.

## 2. Contract-first is mandatory (non-negotiable)

- The approved OpenAPI spec and endpoint governance files are the source of truth for API behavior.
- Implement only approved operations (method/path/operationId), schemas, status codes, auth, and error behavior.
- Do **not** invent endpoints, fields, query params, error codes, statuses, or auth rules.
- If contract and implementation/docs conflict, or required behavior is missing/ambiguous: **stop and report the conflict/blocker**. Do not guess.
- Any contract change must follow `docs/api/README.md` and be proposed/approved before implementation. Update spec + governance + generated artifacts together.

## 3. Scope and change control

- Work only within the approved task scope and assigned operation IDs/files.
- Keep PRs small, reviewable, and traceable to requirements/operation IDs/tests.
- Do not make unrelated refactors, dependency upgrades, or “cleanup” unless explicitly required.
- Do not weaken validation, tests, security controls, CI gates, or contract checks.
- Do not bypass reviewers, protected checks, or release controls.

## 4. Implementation rules (V-Inveztor)

- Follow existing repo patterns and naming (NestJS modular monolith in `apps/api`, Next.js in `apps/web`, shared contracts/client in `packages/*`).
- Preserve API error envelope/correlation behavior and existing architecture boundaries.
- Database changes require timestamp-ordered SQL migrations in `database/migrations/`; never edit an already-shared/applied migration.
- Update `contracts/governance/runtime-coverage.json` and tests in the same change when implementation coverage changes.
- Use `.env`/`.env.test` patterns already in repo; never commit secrets or print secret values.

## 5. Required validation and evidence (before PR)

Run all relevant local gates for the change. For API/contract/backend changes, run before opening a PR (or before marking ready):

- `pnpm docker:up` (if DB/integration tests required)
- `pnpm db:migrate`
- `pnpm db:seed` (when needed by local/e2e flows)
- `pnpm db:migrate --test` (when e2e/integration DB is used)
- `pnpm format:check`
- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm test:e2e` (for API/runtime behavior changes)
- `pnpm build`
- `pnpm openapi:lint`
- `pnpm openapi:check`
- `pnpm openapi:mock:check`
- `pnpm openapi:diff` (or the repo’s contract diff gate equivalent used by CI)

If a check cannot run, report **BLOCKED/NOT RUN** with the reason and exact command. Never claim PASS without execution evidence.

## 6. Reporting / PR evidence (required)

Every implementation handoff/PR must include:

- task/sprint/operation IDs and scope
- contract impact (`none` or exact spec/governance artifacts changed)
- files changed (created/modified) and why
- DB/migration impact
- security/tenant/auth considerations
- validation results table (command, result, evidence/notes)
- risks, follow-ups, and any blocked checks

Use `docs/templates/implementation-report.md` for non-trivial work.

## 7. Stop conditions (must stop and report)

Stop and ask for direction when:

- requirements/acceptance criteria are missing or contradictory
- contract is missing/ambiguous/conflicting for the requested behavior
- a needed change would be breaking or outside approved scope
- a security/privacy/auth/tenant-boundary decision is unclear
- an unexpected unrelated workspace change conflicts with the task
- required checks cannot be executed

## 8. Definition of done

Done means: approved scope implemented, contract/governance alignment verified, required tests/checks executed with evidence, docs/runtime coverage updated as needed, and PR is reviewable for human approval. Agents do not self-approve merges or production releases.
