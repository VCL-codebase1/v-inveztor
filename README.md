# V-Inveztor

V-Inveztor is VethanCon Technologies' financing marketplace. This workspace provides the web shell, API bootstrap, PostgreSQL lifecycle, and the approved V1 API contract. The API currently serves the two foundation operations, `GET /api/v1/health` and `GET /api/v1/health/ready`. The contract keeps all 72 operations available for implementation planning and client generation.

## Prerequisites

- Git, Node.js **24.23.0**, and pnpm **10.34.9**. Use `nvm install && nvm use` from the repository root if you use nvm.
- Docker Engine or Docker Desktop with Docker Compose v2 for local PostgreSQL and container checks.
- oasdiff **1.42.0** for compatibility checks. The optional commands below install it for the current shell.

## Start locally

For frontend work without NestJS or PostgreSQL, follow the [contract mock quickstart](docs/api/README.md#develop-against-the-contract).

Clone the team Git repository, enter its checkout, and run:

```sh
npm install --global pnpm@10.34.9
pnpm install --frozen-lockfile
cp -n .env.example .env
cp -n apps/api/.env.example apps/api/.env
cp -n apps/api/.env.test.example apps/api/.env.test
cp -n apps/web/.env.example apps/web/.env.local
pnpm docker:up
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Open [the web app](http://localhost:3000/). The shell displays the result of a server-side call to the API. Start the apps separately with `pnpm dev:web` and `pnpm dev:api`.

```sh
curl -fsS http://127.0.0.1:3001/api/v1/health
curl -fsS http://127.0.0.1:3001/api/v1/health/ready
```

Development PostgreSQL uses host port 5433 and a persistent volume. The disposable test instance uses 5434. Both ports bind to loopback. Use `pnpm docker:down` to stop the services. The development volume persists and the test instance requires migrations after restart. Follow the [database guide](docs/database/README.md) to reset local development data selectively.

## Verify changes

```sh
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm db:migrate --test
pnpm test:e2e
pnpm build
pnpm openapi:lint
pnpm openapi:check
pnpm openapi:mock:check
pnpm audit --audit-level high
```

```sh
bash infrastructure/scripts/install-oasdiff.sh "$PWD/node_modules/.contract-tools"
export PATH="$PWD/node_modules/.contract-tools:$PATH"
pnpm openapi:diff
```

Use `pnpm format` to apply formatting and `pnpm openapi:generate` to rebuild the bundle and client types after a reviewed contract edit. Use `pnpm build:web` or `pnpm build:api` for a targeted production build.

## Project guides

- [Agent instructions (mandatory)](AGENTS.md) and [AI-agent governance](docs/engineering/ai-agent-governance.md)
- [Documentation index](docs/README.md) and [architecture](docs/architecture/README.md)
- [Development and environment](docs/development/README.md) and [testing](docs/development/testing.md)
- [Database and migrations](docs/database/README.md)
- [API governance](docs/api/README.md) and [original contract handoff](contracts/README.md)
- [Security and financial correctness](docs/security/README.md)
- [Containers and CI](docs/deployment/README.md)
- [Decision records](docs/decisions/README.md) and [contributing](CONTRIBUTING.md)
