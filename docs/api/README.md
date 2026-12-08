# Contract governance

The [OpenAPI specification](../../contracts/openapi/openapi.yaml) controls methods, paths, operation IDs, request and response schemas, status codes, and security. The [approved endpoint registry](../../contracts/governance/approved-endpoints.json) records the 72 approved operations. The [runtime coverage inventory](../../contracts/governance/runtime-coverage.json) records which approved operations and statuses the foundation implements and tests.

## Contract changes

1. Propose the method, path, authorization, request and response shapes, error codes, and compatibility impact. Obtain contract owner review before implementation. An approved contract PR can precede the implementation PR. For a combined PR, obtain approval of the contract proposal before writing the implementation.
2. Update the source specification and registry when appropriate. Run `pnpm openapi:lint` and `pnpm openapi:generate` and commit the generated bundle and TypeScript declarations. Frontend requests consume `@v-inveztor/api-client`.
3. Add executable Supertest cases for implemented operations and update the runtime coverage inventory in the same change. Validate status, content type and body against the operation’s actual OpenAPI response. Exercise request validation, required fields, unsuccessful responses, and resource-level authentication and authorization where applicable.
4. Review the CI contract summary and download its structural diff for component changes. Identify compatibility in the PR description and describe behavior, authorization, or other changes that automated tooling cannot infer. A change with no contract impact leaves the source and artifacts clean.

The contract gate validates and bundles the contract, checks operation ID uniqueness and references, checks generated output for drift, and runs oasdiff. Frontend type checking and Supertest conformance are independent required CI checks. The backend currently serves and verifies only the two S0 health routes. Both are public. Existing tests exercise liveness 200/400 and readiness 200/400/503. Generic framework errors outside those cases, future operations, business data, authentication and authorization controls remain outside automated conformance coverage.

## Branch baselines

| Workflow event                                      | Baseline                                                                                                                   |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Feature PR into `dev`                               | The PR target revision of `dev`, compared with GitHub's proposed merge commit                                              |
| Push to `dev`                                       | The previous integrated revision, compared with the newly merged state                                                     |
| Release PR from `dev` into `main` or push to `main` | The latest successful deployment in the GitHub `production` environment, resolved to its exact commit and generated bundle |

Before the first production deployment, use the [pinned approved foundation baseline](../../contracts/governance/bootstrap-release.json). Once deployment records exist, a missing successful production baseline fails the release check. The deployment workflow must mark the exact deployed commit successful only after production smoke and health checks pass. Record rollbacks as fresh deployments of the rolled-back commit. Each release report includes the deployment ID, Git SHA, contract version and bundle digest. Archive the report alongside release evidence.

Both branches block breaking changes by default. For an intentional break, the CTO must first review and land a compatibility record in the relevant target branch. Put the plan under `docs/decisions/` and add an entry to [compatibility approvals](../../contracts/governance/compatibility-approvals.json) with `target` (`dev` or `main`), `baseCommit`, `candidateBundleSha256` and `plan` (the repository-relative path). The gate reads approvals and the plan from the protected base revision. Any change to the proposed bundle requires a new approval. Before promoting an intentional break to `main`, land the production approval record through a policy-only `dev` → `main` PR and sync that revision back into `dev`.

The contract summary lists oasdiff's detected API changes and compatibility result. The `api-contract-report` artifact contains its Markdown summary, machine-readable structural diff and breaking-change findings.

Rendered reference can be built with `pnpm exec redocly build-docs contracts/openapi/openapi.yaml --output /tmp/inveztor-api.html`.
