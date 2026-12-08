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

`CI` runs on pull requests and pushes to `main`. GitHub jobs have read-only repository access. They use the version files and frozen lockfile.

| Job                          | Gate                                                                                   |
| ---------------------------- | -------------------------------------------------------------------------------------- |
| `quality`                    | Format, lint, type checking, tests and production builds                               |
| `contract`                   | Redocly, endpoint registry, generated outputs and oasdiff against release and Git base |
| `dependency-audit`           | High or critical npm dependency findings                                               |
| `integration-and-containers` | Compose startup, migrations, seed, Supertest, image builds and container health probes |

The repository owner must configure branch protection and team ownership before requiring the checks. Deployment workflows, releases and credentials require an approved hosting, backup, observability and incident response plan. The current workflow only builds and locally exercises containers.
