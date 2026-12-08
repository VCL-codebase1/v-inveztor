# Docker and CI

## Local services and image smoke tests

`pnpm docker:up` starts the persistent development database and the disposable test database. Host-mode Next.js and NestJS run outside Docker. Use the optional Compose overlay to exercise both production images locally:

```sh
pnpm docker:up
pnpm db:migrate
bash infrastructure/scripts/container-smoke.sh
docker compose -f docker-compose.yml -f infrastructure/docker/compose.apps.yml down
```

Build directly from the root with:

```sh
docker build -t v-inveztor-api -f Dockerfile .
docker build -t v-inveztor-web -f apps/web/Dockerfile .
```

The API image carries the compiled application and pruned production dependencies. The web image uses Next.js standalone output with static files and public assets. Both run as non-root Node processes and have HTTP health checks. The API image checks liveness. Use `/api/v1/health/ready` to gate traffic after an independently applied migration. The overlay uses Docker DNS (`postgres:5432` and `api:3001`). Shell and Compose local examples use loopback-bound published ports.

## GitHub Actions

`CI` runs on pull requests targeting `dev` and `main` and pushes to both branches. GitHub jobs have read-only repository access. They use the version files and frozen lockfile.

| Job                          | Gate                                                                                                            |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `quality`                    | Format, lint, type checking, tests and production builds                                                        |
| `contract`                   | Redocly, endpoint registry, generated outputs, mandatory oasdiff comparison and release report                  |
| `dependency-audit`           | High or critical npm dependency findings                                                                        |
| `integration-and-containers` | Compose startup, migrations, seed, Supertest with OpenAPI conformance, image builds and container health probes |

Feature branches merge into `dev` after one approval and all four checks. Promote `dev` through a release PR into `main` with two approvals and the production baseline gate. Keep merge commits for releases and sync `main` into `dev` after promotion so the next release is based on the latest production branch. [API governance](../api/README.md) defines the approval process for breaking changes.

The `staging` environment is reserved for `dev`, and `production` for `main` with a separate approval and self-approval disabled. Deployment jobs and credentials require an approved hosting target and release runbook. The current workflow builds and exercises containers on its CI runner.
