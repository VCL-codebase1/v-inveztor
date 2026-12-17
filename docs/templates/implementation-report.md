# Implementation Report (V-Inveztor)

- **Task / issue:**
- **Sprint / operation IDs:**
- **Branch / PR:**
- **Commit SHA:**
- **Agent / owner:**
- **Date:**

## Scope

- **In scope:**
- **Out of scope:**

## Contract impact

- **Impact:** `none` | `contract change proposed/approved` | `governance/runtime coverage updated`
- **OpenAPI / governance files changed:**
- **Notes (status codes/auth/schemas/error envelope):**

## Files changed

-

## Database / migration impact

- **Migration:** `none` | `<timestamp_name.sql>`
- **Backward/rollback notes:**

## Security / tenancy / privacy checks

- Auth/authz/resource ownership:
- Input validation:
- Sensitive data/logging/secrets:
- Abuse/rate-limit considerations (if applicable):

## Validation evidence

Use only `PASS`, `FAIL`, `BLOCKED`, `NOT RUN`, `NOT APPLICABLE`.

| Check                  | Command                   | Result | Evidence / notes |
| ---------------------- | ------------------------- | ------ | ---------------- |
| Docker/DB up           | `pnpm docker:up`          |        |                  |
| DB migrate             | `pnpm db:migrate`         |        |                  |
| DB seed                | `pnpm db:seed`            |        |                  |
| Test DB migrate        | `pnpm db:migrate --test`  |        |                  |
| Format                 | `pnpm format:check`       |        |                  |
| Lint                   | `pnpm lint`               |        |                  |
| Typecheck              | `pnpm typecheck`          |        |                  |
| Unit/integration tests | `pnpm test`               |        |                  |
| E2E tests              | `pnpm test:e2e`           |        |                  |
| Build                  | `pnpm build`              |        |                  |
| OpenAPI lint           | `pnpm openapi:lint`       |        |                  |
| OpenAPI check          | `pnpm openapi:check`      |        |                  |
| OpenAPI mock check     | `pnpm openapi:mock:check` |        |                  |
| OpenAPI diff           | `pnpm openapi:diff`       |        |                  |

## Risks / follow-ups

-

## Handoff

- **Ready for review:** yes/no
- **Blocked by:** (if any)
