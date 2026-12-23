# VTL Product Addendum (V-Inveztor)

This addendum maps VTL governance to this repository's actual structure. Use this instead of generic template paths.

## Product identity

- **Product:** V-Inveztor
- **Repository:** `VCL-codebase1/v-inveztor` (local workspace: `/Users/apple/Documents/v-inveztor`)
- **Primary stack:** Next.js (`apps/web`) + NestJS (`apps/api`) + PostgreSQL + Kysely/pg + pnpm/Turbo monorepo
- **Governance baseline:** VTL ANSEF-001 (adapted), contract-first / AI-agent-first

## Authoritative paths (use these)

- **Agent entrypoint:** `AGENTS.md`
- **Governance:** `docs/engineering/ai-agent-governance.md`
- **API contract (source of truth):** `contracts/openapi/openapi.yaml`
- **Endpoint registry (approved ops list):** `contracts/governance/approved-endpoints.json`
- **Endpoint register (sprint/order/ownership):** `contracts/governance/endpoint-register.yaml`
- **Runtime coverage inventory:** `contracts/governance/runtime-coverage.json`
- **Test matrix:** `contracts/governance/test-matrix.yaml`
- **Sprint plan:** `contracts/governance/sprint-plan.yaml`
- **Contract workflow/gates:** `docs/api/README.md`
- **Architecture:** `docs/architecture/README.md`
- **Development/env notes:** `docs/development/README.md`
- **Database workflow:** `docs/database/README.md`
- **Security notes:** `docs/security/README.md`
- **Deployment notes:** `docs/deployment/README.md`
- **CI workflow:** `.github/workflows/ci.yml`

## Branch / PR operating rules

- Integration branch: `dev`
- Production release PRs: `dev` -> `main` (human-controlled)
- Feature/fix branches from `dev` (short-lived)
- Open PRs to `dev` for feature work unless explicitly directed otherwise
- Agents do **not** merge PRs or approve releases

## Required local commands (evidence before PR)

Run from repo root unless noted.

### Setup / DB

- `pnpm install --frozen-lockfile`
- `pnpm docker:up`
- `pnpm db:migrate`
- `pnpm db:seed`
- `pnpm db:migrate --test`

### Quality / tests

- `pnpm format:check`
- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm test:e2e`
- `pnpm build`

### Contract gates

- `pnpm openapi:lint`
- `pnpm openapi:check`
- `pnpm openapi:mock:check`
- `pnpm openapi:diff` (uses oasdiff; install/provide oasdiff binary if missing locally)

### Useful dev commands

- `pnpm dev:web`
- `pnpm dev:api`
- `pnpm openapi:mock` (mock on `http://127.0.0.1:4010/api/v1`)

## Environment / secrets

- Local env files follow existing repo patterns (`.env`, `apps/api/.env`, `apps/api/.env.test`, `apps/web/.env.local`).
- Never commit secrets or paste secret values into logs/PRs/docs.
- Use test DB for integration/e2e (`TEST_DATABASE_URL` / `postgres-test`).

## Implementation evidence minimum (paste in PR/report)

- Sprint + operation IDs
- Contract impact (`none` or exact files)
- Commands run + PASS/FAIL/BLOCKED/NOT RUN
- Test evidence (including e2e/conformance where applicable)
- Migration impact (`none` or migration filename + notes)
- Risks/follow-ups

## Known local caveat

- `pnpm openapi:diff` may require `oasdiff` installed on PATH. CI installs it; locally install the pinned-compatible binary or set PATH before running.
