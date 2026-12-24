# Environment Configuration Register (V-Inveztor)

Do not store secret values in this file.

| Environment         | Purpose                                     | Source of config                                               | Deploy/workflow owner     | URL/endpoint                                                    | Access policy                     | Notes                                                   |
| ------------------- | ------------------------------------------- | -------------------------------------------------------------- | ------------------------- | --------------------------------------------------------------- | --------------------------------- | ------------------------------------------------------- |
| Local dev           | Developer/agent implementation              | `.env`, `apps/api/.env`, `apps/web/.env.local`, Docker Compose | Developer                 | Web `http://localhost:3000`, API `http://127.0.0.1:3001/api/v1` | Local only; no production secrets | Uses local Postgres (`5433`) and test Postgres (`5434`) |
| Local contract mock | Frontend/contract-first integration         | OpenAPI artifacts + CLI                                        | Developer                 | Mock `http://127.0.0.1:4010/api/v1`                             | Local only                        | Run via `pnpm openapi:mock`                             |
| CI (GitHub Actions) | Required quality/contract/integration gates | `.github/workflows/ci.yml` + repo scripts                      | Repo maintainers / DevOps | N/A                                                             | Protected workflow/config         | Must pass before merge                                  |
| Remote development  | Shared dev validation                       | TODO(VTL): define                                              | TODO(VTL): define         | TODO(VTL): define                                               | TODO(VTL): define                 | No secrets in repo                                      |
| Staging             | Pre-production validation/UAT               | TODO(VTL): define                                              | TODO(VTL): define         | TODO(VTL): define                                               | TODO(VTL): define                 | Promote only after dev/CI evidence                      |
| Production          | Live environment                            | TODO(VTL): define protected deployment workflow/env            | TODO(VTL): define         | TODO(VTL): define                                               | Protected, least privilege        | Human-approved releases only                            |

## Configuration rules

- Keep secrets in approved secret stores / protected CI-CD secrets only.
- Use separate credentials per environment; never reuse production secrets in dev/staging.
- Prefer non-secret config in env files/templates; document variable names only.
- Record environment ownership and deployment workflow before enabling remote/staging/prod automation.
- Any production release must reference CI evidence and approved change scope.
