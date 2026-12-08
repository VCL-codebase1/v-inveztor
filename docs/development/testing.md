# Testing

| Command                           | Verifies                                                                                                                             |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm test`                       | Nest configuration and request validation, React shell and retry UI, typed API request behavior, and the preserved contract baseline |
| `pnpm db:migrate --test`          | Applies SQL to a disposable database whose name ends in `_test`                                                                      |
| `pnpm test:e2e`                   | Nest boot, actual PostgreSQL readiness, contract response validation, runtime route inventory, and error/header/CORS behavior        |
| `pnpm openapi:lint`               | Redocly and the complete operation registry                                                                                          |
| `pnpm openapi:check`              | Byte-level regeneration of the bundle and TypeScript declarations                                                                    |
| `pnpm openapi:diff`               | Semantic compatibility against the approved release baseline, or a supplied baseline file                                            |
| `pnpm typecheck` and `pnpm build` | Next route types, app and client types, and production builds                                                                        |

The test database setup is explicit so E2E never infers a URL from the development connection. Start the test service and apply its migrations before running E2E. To add contract tests, validate the body against the checked-in OpenAPI schema and assert the actual status code and key headers. Add positive, failure, authorization and concurrency tests to business slices when their specifications are approved.
