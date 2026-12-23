# Development and environment

Follow the [root setup](../../README.md) to install dependencies and create local configuration files. Use `pnpm dev:web` or `pnpm dev:api` from the root to start one app. The API's development runner watches emitted TypeScript and restarts Nest when the output changes. Next.js provides App Router hot reload. For a host-mode production smoke test after `pnpm build`, run `pnpm --filter @v-inveztor/api start` and `pnpm --filter @v-inveztor/web start` in separate terminals.

## Frontend

The route tree starts in `apps/web/src/app`. Use server components by default and client components for interactive UI. Fetch through `@v-inveztor/api-client`, validate server-only configuration, and keep secrets away from client component imports and `NEXT_PUBLIC_*` variables. Distinguish an unavailable API from a page error. Route boundaries provide loading feedback and a retry action. Use semantic elements, keyboard interaction and labeled controls for all new UI.

## Backend

The entry point is `apps/api/src/main.ts`. Register cross-cutting HTTP controls in `configureHttp` so the same configuration applies in the integration tests. Keep controllers thin and validate input with concrete DTO classes. For future actor-aware endpoints, authenticate in a guard and authorize resource or organization access within the owning use case. Use the error envelope and correlation ID from the contract.

## Variables

| Scope and file               | Variable                                                           | Default or example                                                                                 |
| ---------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| API `apps/api/.env`          | `HOST`                                                             | `127.0.0.1`; use `0.0.0.0` inside its container                                                    |
| API                          | `PORT`                                                             | `3001`                                                                                             |
| API                          | `DATABASE_URL`                                                     | Required PostgreSQL URL, e.g. the included development URL on host port 5433                       |
| API                          | `CORS_ORIGINS`                                                     | Comma-separated exact HTTP(S) origins; empty disables cross-origin access                          |
| API                          | `DOCUMENT_UPLOAD_BASE_URL`                                         | Exact upload origin; defaults to `https://uploads.v-inveztor.invalid`; configure before deployment |
| API                          | `NODE_ENV`                                                         | `development`, `test`, or `production`                                                             |
| Web `apps/web/.env.local`    | `API_BASE_URL`                                                     | Required server-side URL ending in `/api/v1`, evaluated at request time                            |
| Web development/CI           | `NEXT_TELEMETRY_DISABLED`                                          | `1` disables Next.js telemetry                                                                     |
| API E2E `apps/api/.env.test` | `TEST_DATABASE_URL`                                                | Isolated PostgreSQL URL on port 5434, database name ending in `_test`                              |
| Local Compose root `.env`    | `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`                | Development instance bootstrap values                                                              |
| Local Compose root `.env`    | `POSTGRES_TEST_DB`, `POSTGRES_TEST_USER`, `POSTGRES_TEST_PASSWORD` | Test instance bootstrap values                                                                     |
| Compose app overlay          | `DOCKER_DATABASE_URL`                                              | Internal PostgreSQL URL using `postgres:5432`                                                      |

Shell-supplied variables take precedence over the application templates. Update corresponding URLs when changing local Compose credentials. Database initialization variables only apply to a new PostgreSQL data directory. Use the secret store and injected environment for deployed instances.
