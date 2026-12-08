# Architecture

Next.js renders the placeholder shell and calls the NestJS API using the generated OpenAPI types and the shared fetch client. The API is a modular monolith. Kysely and `pg` keep persistence in a single PostgreSQL database. The two apps can run on the host for development or in separate containers. The local test database is isolated in a separate instance.

| Workspace area                                                   | Responsibility                                                                       |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `apps/web`                                                       | Next.js App Router, reusable shell, server-side API integration and Vitest tests     |
| `apps/api`                                                       | NestJS bootstrap, HTTP controls, health, database lifecycle and Jest tests           |
| `packages/api-client`                                            | OpenAPI-derived, typed request client                                                |
| `packages/contracts`                                             | Generated TypeScript declarations                                                    |
| `packages/config-typescript`, `config-eslint`, `config-prettier` | Shared engineering configuration                                                     |
| `packages/shared-types`, `utilities`                             | Reserved until a concrete shared consumer exists                                     |
| `contracts`                                                      | Specification, immutable handoff baseline, registry, governance and generated bundle |
| `database`                                                       | Migrations, local seeds and their entry points                                       |
| `infrastructure`, `.github`, `scripts`                           | Container tooling, CI and contract automation                                        |

The `apps/api/src/modules` ownership guide defines the future business module map. Introduce Nest modules when the first approved slice needs a provider, controller, or model. Within a slice, domain rules and application use cases stay independent of HTTP and the database driver. Cross-module calls use a deliberately exported application service or event. The owning module controls changes to its records.

A single small API deployment and a bounded PostgreSQL connection pool are appropriate starting points for approximately 1,000 users. Actual sizing depends on concurrency and query cost. Before the pilot, establish representative traffic and a load-test baseline. Scale stateless app replicas as needed and budget total pool connections across replicas. The supplied architecture's queues, worker processes, object storage, and telemetry stack apply when the corresponding implementation slices and operating decisions are approved.
