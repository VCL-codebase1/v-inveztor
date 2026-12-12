# Testing

| Command                           | Verifies                                                                                                                             |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm test`                       | Nest configuration and request validation, React shell and retry UI, typed API request behavior, and the preserved contract baseline |
| `pnpm db:migrate --test`          | Applies SQL to a disposable database whose name ends in `_test`                                                                      |
| `pnpm test:e2e`                   | Nest boot, actual PostgreSQL readiness, contract response validation, runtime route inventory, and error/header/CORS behavior        |
| `pnpm openapi:lint`               | Redocly and agreement between OpenAPI, the endpoint inventory, sprint plan, test matrix, and runtime coverage entries                |
| `pnpm openapi:check`              | Byte-level regeneration of the bundle and TypeScript declarations                                                                    |
| `pnpm openapi:mock:check`         | Mock HTTP liveness, response schema and selection of a documented readiness error                                                    |
| `pnpm openapi:diff`               | Semantic compatibility against the approved release baseline, or a supplied baseline file                                            |
| `pnpm typecheck` and `pnpm build` | Next route types, app and client types, and production builds                                                                        |

The test database setup is explicit so E2E never infers a URL from the development connection. Start the test service and apply its migrations before running E2E. To add contract tests, validate the body against the checked-in OpenAPI schema and assert the actual status code and key headers. Add positive, failure, authorization and concurrency tests to business slices when their specifications are approved.

## Run Redocly against a local API

Follow the [local setup](../../README.md#start-locally), then start NestJS with `pnpm dev:api`. In a second terminal, run this command from the repository root:

```sh
pnpm exec redocly respect health.arazzo.yaml --server inveztor=http://127.0.0.1:3001/api/v1
```

The shared workflow calls `GET /api/v1/health` and checks the HTTP status, response content type, and OpenAPI response schema. It also asserts that `data.status` is `ok`. The project lockfile supplies the same Redocly version to each developer. Use `pnpm test:e2e` for PostgreSQL readiness and documented error responses.
