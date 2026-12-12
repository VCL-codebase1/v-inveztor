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

The API image carries the compiled application and pruned production dependencies. The web image uses Next.js standalone output with static files and public assets. Both use the pinned Node.js 24.23.0 Debian Trixie slim runtime, apply pinned Debian security package updates, exclude npm and Corepack from the runtime filesystem, run as non-root Node processes, and have HTTP health checks. The API image checks liveness. Use `/api/v1/health/ready` to gate traffic after an independently applied migration. The overlay uses Docker DNS (`postgres:5432` and `api:3001`). Shell and Compose local examples use loopback-bound published ports.

## GitHub Actions

`CI` runs on pull requests targeting `dev`, `staging`, and `main` and pushes to those branches. CI jobs use read-only repository access. The staging deploy job uses the staging environment credentials. They use the version files and frozen lockfile.

| Job                          | Gate                                                                                                                                             |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `quality`                    | Format, lint, type checking, tests and production builds                                                                                         |
| `contract`                   | Redocly, endpoint registry, generated outputs, mandatory oasdiff comparison and release report                                                   |
| `dependency-audit`           | Dependency audit, Gitleaks secret scan, and CodeQL source analysis                                                                               |
| `integration-and-containers` | Compose startup, migrations, seed, Supertest with OpenAPI conformance, image builds, Trivy scanning, k6 performance, and a homepage asset budget |

Feature branches merge into `dev` after one approval and all four checks. Merge a promotion PR from `dev` into `staging` when the team has a candidate. A green push to `staging` deploys automatically. Hold the staging branch steady while the team verifies the application.

Open a release PR from `staging` into `main` after sign-off. It needs one code-owner approval, a successful staging deployment for the exact source commit, and the production contract baseline gate. Keep merge commits for promotions and sync `main` into `dev` after the release. [API governance](../api/README.md) defines the approval process for breaking changes.

The GitHub `staging` environment accepts `staging` after the [cutover](../../infrastructure/hostinger/README.md#activate-the-staging-branch). The `production` environment accepts `main` with a separate deployment approval and self-approval disabled. Production deployment automation requires an approved hosting target and release configuration.

## Hostinger staging

The [Hostinger staging runbook](../../infrastructure/hostinger/README.md) covers the Compose stack, Caddy routing, database roles, migrations and first deployment.

## Security and performance gates

- Gitleaks scans committed history reachable from the tested revision. It redacts its output and fails on findings. The code-owned allowlist records one historical false positive in handoff prose by its exact finding fingerprint. pnpm blocks high or critical dependency advisories.
- CodeQL analyzes JavaScript and TypeScript with the security-extended suite. CI fails on security severity 7.0 or higher and retains the SARIF report as the `codeql-findings` artifact.
- Trivy scans the API and web images that passed startup checks. High or critical findings with an available fix block the job. The JSON reports in `container-and-performance-reports` cover that fixable set.
- k6 sends 10 API readiness requests per second and 2 server-rendered homepage requests per second for 15 seconds against the loopback-bound CI containers. The test fails on incorrect responses, dropped iterations, or p95 response time of 250 ms or more for API readiness or 750 ms or more for the homepage.
- The production homepage has a first-load budget of 250 KiB gzipped JavaScript and 30 KiB gzipped CSS. CI fetches the Next.js static assets referenced by its HTML, counts each once, and records both totals. The same artifact carries the k6 summary.

These performance gates cover the foundation routes on a single CI runner. They establish a regression baseline for readiness and page delivery. Add representative data, approved workload scenarios, and browser measurements as business features become available.

To run the performance checks against local production images after migrating the development database:

```sh
bash infrastructure/scripts/container-smoke.sh
bash infrastructure/scripts/install-ci-tool.sh k6 "$PWD/node_modules/.ci-tools"
"$PWD/node_modules/.ci-tools/k6" run infrastructure/performance/smoke.js
node scripts/check-web-budget.mjs
```
