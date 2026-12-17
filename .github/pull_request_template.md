## Summary

- **Task/issue:**
- **Sprint / operation IDs:**
- **Scope (in):**
- **Scope (out):**

Describe the change and affected applications/modules.

## Contract impact

- **Impact:** `none` | `contract change proposed+approved` | `governance/runtime coverage updated`
- **Changed contract/governance files:**
- **Compatibility notes:**

Link the approved contract change/proposal when applicable. For a breaking release, link the previously approved CTO migration plan.

## Database / migration impact

- **Migration:** `none` | `<timestamp_name.sql>`
- **Ordering / backward compatibility / recovery:**

## Verification evidence

Use `PASS`, `FAIL`, `BLOCKED`, `NOT RUN`, or `NOT APPLICABLE`. Do not mark PASS without evidence.

| Check              | Command                   | Result | Evidence / notes |
| ------------------ | ------------------------- | ------ | ---------------- |
| Format             | `pnpm format:check`       |        |                  |
| Lint               | `pnpm lint`               |        |                  |
| Typecheck          | `pnpm typecheck`          |        |                  |
| Tests              | `pnpm test`               |        |                  |
| E2E                | `pnpm test:e2e`           |        |                  |
| Build              | `pnpm build`              |        |                  |
| OpenAPI lint       | `pnpm openapi:lint`       |        |                  |
| OpenAPI check      | `pnpm openapi:check`      |        |                  |
| OpenAPI mock check | `pnpm openapi:mock:check` |        |                  |
| OpenAPI diff       | `pnpm openapi:diff`       |        |                  |

## Security / tenancy / risks

- **Auth/tenant impact:**
- **Sensitive data/secrets:** none / describe
- **Risks / follow-ups:**

## Agent / reviewer notes

- Link implementation report if used: `docs/templates/implementation-report.md`
- Confirm no unrelated files/changes were included.
