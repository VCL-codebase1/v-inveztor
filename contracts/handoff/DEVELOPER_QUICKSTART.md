# Developer quick start

## Runtime assumptions
- Node.js 22.12+ and npm compatible with it (Redocly CLI v2 is ESM-only and currently requires Node 22.12+ or newer supported LTS).
- Git.
- Docker is optional for local PostgreSQL and oasdiff/Prism alternatives.
- Backend repository: NestJS + TypeScript + PostgreSQL.
- Frontend repository: Next.js + TypeScript.

## Copying the pack into both repositories
The **contract repository** should be the canonical home for this pack. For initial local work, copy these items into the root of both backend and frontend repositories:

- `openapi/`
- `governance/`
- `redocly.yaml`
- `package.json` (merge scripts and devDependencies into each repo; do not overwrite the app package file)
- `scripts/check-endpoint-registry.mjs`
- `.github/workflows/api-contract.yml` (normally maintained in the contract repo and mirrored into backend CI)

The backend and frontend teams must consume the same tagged contract release/commit. Do not edit two independent copies and then reconcile later. The contract repo remains authoritative.

## Install and validate
From the folder containing the copied contract pack:

```bash
npm install
npm run api:lint
npm run api:registry
npm run test:contract
npm run api:bundle
npm run api:docs
```

After the first successful install, commit the generated `package-lock.json` and use `npm ci` in CI/local clean installs to lock tool versions. The supplied CI currently uses `npm install` because this pack is distributed without a generated lockfile.

## Start a mock API for frontend development

```bash
npm run api:mock
```

Prism listens on `http://localhost:4010` and exposes the contract routes under `/api/v1`. Install the frontend client dependency from `frontend-example/package.fragment.json` (`openapi-fetch`) and the generated types dependency from the contract root. The frontend should set:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:4010/api/v1
```

Prism is a mock, not a database-backed business simulator. Its generated responses are useful for UI development but will not preserve realistic cross-request state unless explicit examples or a custom mock backend are added.

## Generate frontend TypeScript types

```bash
npm run api:types
```

This generates `frontend-example/src/lib/api/schema.d.ts`. Copy the generated schema into the frontend application and use `openapi-fetch` or the team's approved typed HTTP client. Do not hand-maintain duplicate request/response interfaces.

## Install and run oasdiff

`oasdiff` is a Go CLI, not an npm package. On macOS with Homebrew:

```bash
brew install oasdiff
```

Or use the supplied installer (Go required):

```bash
sh scripts/install-oasdiff.sh
```

Compare against the initial baseline:

```bash
oasdiff breaking openapi/baselines/v1.0.0.yaml openapi/openapi.yaml
```

For pull requests, CI compares the changed contract against the base branch contract.

## Backend Supertest/Jest conformance
Copy the example test into the NestJS repo and adapt the `AppModule` import path. Install compatible backend dev dependencies including `jest`, `jest-openapi`, `supertest`, `@nestjs/testing`, `@types/supertest` and the project's TypeScript/Jest transformer. The test verifies actual HTTP response status/body against this OpenAPI contract; it does not replace service unit tests, database integration tests, authorization tests or concurrency tests. Copy `backend-example/test/*` into the NestJS repository's `test/` folder, copy `backend-example/package.fragment.json` scripts/dependencies into the backend `package.json`, and adjust the `AppModule` import if your source layout differs. Run `npm run test:e2e:contract`. The health test calls `assertNestRoutesAreApproved(app)` after app initialization. This is the runtime guard against controller routes being added outside the approved set. It targets NestJS's default Express adapter; adapt the route enumerator if you choose Fastify.

## PostgreSQL
The contract does not prescribe tables. Backend developers should derive persistence models from bounded contexts, preserve tenant/organization isolation, use migrations and use database constraints/transactions for financial invariants. Never allow a frontend caller to set authoritative balances or post ledger entries directly.


## Backend GitHub Actions

An example NestJS repository workflow is supplied at `backend-example/.github/workflows/api-conformance.yml`. Copy it into the backend repository's `.github/workflows/` after copying the contract and tests. It assumes the backend repository has a committed `package-lock.json` and the scripts/dependencies from `backend-example/package.fragment.json` have been merged.
