# V-Inveztor

V-Inveztor is VethanCon Technologies' financing marketplace. This workspace provides the web shell, API bootstrap, PostgreSQL lifecycle, and the approved V1 API contract. The API currently serves the two foundation operations, `GET /api/v1/health` and `GET /api/v1/health/ready`. The contract keeps all 72 operations available for implementation planning and client generation.

## Prerequisites

- Git, Node.js **24.23.0**, and pnpm **10.34.9**. Use `nvm install && nvm use` from the repository root if you use nvm.
- Docker Engine or Docker Desktop with Docker Compose v2 for local PostgreSQL and container checks.
- oasdiff **1.42.0** for compatibility checks. The optional commands below install it for the current shell.

## Start locally

`v-inveztor` is a pnpm + Turborepo monorepo with three apps:

- **`apps/frontend`** (`@v-inveztor/frontend`) — Public marketing site, onboarding, and account portal on `http://127.0.0.1:3002`
- **`apps/web`** (`@v-inveztor/web`) — Web shell on `http://localhost:3000`
- **`apps/api`** (`@v-inveztor/api`) — NestJS API on `http://127.0.0.1:3001`

### 1. First-time setup

Clone the repository, enter its root directory, and run:

```sh
npm install --global pnpm@10.34.9
pnpm install --frozen-lockfile
cp -n .env.example .env
cp -n apps/api/.env.example apps/api/.env
cp -n apps/api/.env.test.example apps/api/.env.test
cp -n apps/web/.env.example apps/web/.env.local
cp -n apps/frontend/.env.example apps/frontend/.env.local
```

### 2. Starting the apps

You can run the full monorepo or start only the app(s) you need from the repository root:

- **Frontend only (UI / landing page work without API or Postgres):**

  ```sh
  pnpm dev:frontend
  ```

  Open [http://127.0.0.1:3002](http://127.0.0.1:3002).
  _(For frontend work against a mocked API contract without NestJS or PostgreSQL, see the [contract mock quickstart](docs/api/README.md#develop-against-the-contract).)_

- **Frontend + API together (recommended for full-stack FE work):**

  ```sh
  pnpm docker:up
  pnpm db:migrate
  pnpm db:seed
  pnpm dev:api
  ```

  And in a second terminal:

  ```sh
  pnpm dev:frontend
  ```

  Ensure `API_BASE_URL=http://127.0.0.1:3001/api/v1` is set in `apps/frontend/.env.local`.

- **Entire monorepo (`web`, `frontend`, and `api` at once):**
  ```sh
  pnpm docker:up
  pnpm db:migrate
  pnpm db:seed
  pnpm dev
  ```
  Open [the public frontend](http://127.0.0.1:3002/) or [the web shell](http://localhost:3000/). You can also start `apps/web` alone with `pnpm dev:web`.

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
