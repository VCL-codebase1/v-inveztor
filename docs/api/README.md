# Contract governance

The [OpenAPI specification](../../contracts/openapi/openapi.yaml) controls methods, paths, operation IDs, request and response schemas, status codes, and security. The [approved endpoint registry](../../contracts/governance/approved-endpoints.json) records the 72 approved operations. The [runtime coverage inventory](../../contracts/governance/runtime-coverage.json) records which approved operations and statuses the foundation implements and tests.

## Develop against the contract

Agree on a reviewed `dev` commit and the operation IDs before splitting a feature between frontend and backend. Use the [sprint plan](../../contracts/governance/sprint-plan.yaml) to pick operations and the [test matrix](../../contracts/governance/test-matrix.yaml) to identify acceptance cases. Once the contract is approved, the frontend can build immediately while the backend developers implement their assigned operations.

```sh
pnpm install --frozen-lockfile
pnpm openapi:mock
```

The mock checks the bundle and generated types against the source and listens on `http://127.0.0.1:4010/api/v1`. Keep it running and start Next.js in a second terminal:

```sh
API_BASE_URL=http://127.0.0.1:4010/api/v1 pnpm dev:web
curl -i -H 'Prefer: code=503' http://127.0.0.1:4010/api/v1/health/ready
```

Use `@v-inveztor/api-client` for typed frontend calls. The mock serves contract examples or schema-generated data. Use `Prefer: code=<status>` on a direct mock request to exercise a documented status. Build screen states with synthetic data. Real session checks, tenant isolation, persistence, and financial workflows require integration against NestJS and PostgreSQL.

Use a placeholder bearer token for mock calls to protected operations such as `GET /api/v1/accounts`.

Backend developers run `pnpm dev:api` with the [local database setup](../../README.md#start-locally) and test their assigned operation IDs with Supertest. When a route is ready, set `API_BASE_URL=http://127.0.0.1:3001/api/v1` and restart Next.js for integration. If either team needs a different field, status, or behavior, raise a contract change for review before implementing it.

## Contract changes

1. Propose the method, path, authorization, request and response shapes, error codes, and compatibility impact. Obtain contract owner review before implementation. An approved contract PR can precede the implementation PR. For a combined PR, obtain approval of the contract proposal before writing the implementation.
2. Update the source specification and synchronize the endpoint registry, endpoint register, test matrix and sprint plan as applicable. Run `pnpm openapi:lint` and `pnpm openapi:generate` and commit the generated bundle and TypeScript declarations. Frontend requests consume `@v-inveztor/api-client`.
3. Add executable Supertest cases for implemented operations and update the runtime coverage inventory in the same change. Validate status, content type and body against the operation’s actual OpenAPI response. Exercise request validation, required fields, unsuccessful responses, and resource-level authentication and authorization where applicable.
4. Review the CI contract summary and download its structural diff for component changes. Identify compatibility in the PR description and describe behavior, authorization, or other changes that automated tooling cannot infer. A change with no contract impact leaves the source and artifacts clean.

The contract gate validates and bundles the contract, checks operation ID uniqueness and references, compares the governance files against OpenAPI, checks generated output for drift, tests mock liveness and readiness error selection, and runs oasdiff. Frontend type checking and Supertest conformance are independent required CI checks. The runtime inventory records coverage for the two S0 health operations and the S1 registration, login, session refresh, logout, password reset intake and confirmation, and email verification. Registration tests cover successful account creation, invalid input, a concurrent duplicate, rate limiting and the documented internal-error envelope.

## S1 registration

The registration slice creates a pending-verification account and returns the contracted access and refresh credentials. The database stores an Argon2id password hash and digests of the opaque session tokens. Account, session and successful registration audit records commit together. Verification delivery and session enforcement belong to their own registered operations.

This slice uses case-insensitive email uniqueness, a 10-minute access lifetime and a seven-day refresh lifetime for development and integration. Production registration returns the documented `403` by default. Enable it with `REGISTRATION_ENABLED=true` only after identity release review covers the session lifetimes, email uniqueness, duplicate response policy and outstanding controls. A duplicate receives the documented generic `409`. Callers can distinguish it from success, so the response alone does not prevent account enumeration. Registration limits attempts per connection source and concurrent work per process. Shared ingress controls, breached-password screening, and capacity testing with representative traffic remain release work.

## S1 login

Send the registered email in `identifier` and the account password to `POST /api/v1/auth/login`. The development identifier is the case-insensitive email used for registration. Active and pending-verification accounts can sign in. Incorrect credentials and unavailable accounts receive the same generic `401` and follow the same Argon2id verification path. Rate limits are per connection source and per normalized identifier. Login and registration share a per-process concurrency cap.

A successful login returns a new session and commits its digests and audit record together. Existing sessions keep their current lifetimes. Production login returns `403` by default. Enable it with `LOGIN_ENABLED=true` only after identity release review covers identifier and eligibility policy, shared ingress limits, and representative capacity testing.

## S1 session refresh

Submit the current refresh token in the JSON body of `POST /api/v1/auth/refresh`. A successful request replaces both token digests in the same session and returns the approved session response. Rotation preserves the original refresh expiry. Access tokens are capped at ten minutes and at the time remaining before the refresh expiry.

Each consumed refresh token is recorded by digest. Reusing it revokes that session, including its latest replacement tokens, and records a security audit event. Concurrent reuse can invalidate the token delivered to the first successful request. Clients should send one refresh request at a time and start a new sign-in when refresh fails. Unknown, expired, consumed and ineligible tokens receive a generic `401`.

Production refresh returns `403` by default. Enable it with `REFRESH_ENABLED=true` after the identity release review covers shared ingress limits, session history retention and token storage. The backend imposes a per-process connection-source limit.

## S1 logout

Send `POST /api/v1/auth/logout` with the current access token as a bearer credential and an empty request body. A successful request returns `204` with an empty response and revokes the session and its refresh token in the same transaction as the audit event. Other sessions stay active. A missing, invalid, expired, or revoked access token returns `401` and a Bearer challenge. An otherwise valid token for a suspended or closed account returns `403`. The endpoint shares the authentication concurrency cap and limits requests by connection source.

## S1 password reset requests

Submit the account email to `POST /api/v1/auth/forgot-password`. Well-formed requests within rate limits receive the same `202 MessageResponse` for eligible, unknown, and ineligible accounts. The service stores a request ID and timestamp for each accepted request. It attaches a delivery target only for an active account with a verified email. Use that user reference to recheck the account and its current email at delivery time. Unknown addresses are never persisted, and intake never creates a reset token or changes a password or session.

The database records are durable intake for a future delivery worker. This slice has no mail delivery. Production intake returns `403` by default. Enable `PASSWORD_RESET_REQUEST_ENABLED=true` after the recovery policy, mail provider and worker, reset-token lifecycle, intake retention, and shared rate limits are approved. The application currently limits requests per connection source and normalized email in each process.

## S1 password reset confirmation

Submit the reset token and `newPassword` to `POST /api/v1/auth/reset-password`. The endpoint consumes a valid token, stores the new Argon2id password hash, revokes the account's existing sessions, invalidates its other pending reset requests, and records an audit event in one PostgreSQL transaction. Unknown, expired, used, superseded, and ineligible tokens receive the same `401`.

Confirmation accepts tokens tied to an active account's current verified email. Storage accepts only token and recipient email digests and limits expiry to 30 minutes after issuance. A future delivery worker must recheck the account and request under the account lock, generate an opaque high-entropy token, and persist its digest before delivery. Local tests seed synthetic token records directly. Production confirmation returns `403` by default. Enable `PASSWORD_RESET_ENABLED=true` after the identity release review covers delivery, the full token lifecycle, retention, and shared rate limits.

## S1 email verification

Submit the token to `POST /api/v1/auth/verify-email`. A successful request consumes the token, marks the account active with a verified email, invalidates sibling verification tokens, and writes an audit event in one PostgreSQL transaction. Unknown, expired, already used, superseded, and ineligible tokens return a generic `401`.

Verification applies to pending accounts and binds tokens to the current email. Storage accepts only digests, with expiry up to 24 hours after issuance. The endpoint limits attempts by connection source and shares the authentication concurrency cap. Local tests use synthetic tokens. Production verification returns `403` by default until the token issuance and delivery flow is approved and available. Verification resend is a separate endpoint.

## S1 verification resend

Submit an email to `POST /api/v1/auth/resend-verification`. Eligible, unknown, and ineligible emails receive the same `202 MessageResponse` within rate limits. Each accepted request stores a correlation ID and timestamp. Only a pending, unverified account is attached as a delivery target. Intake stores no email address or verification token and leaves existing tokens and account state intact.

This slice saves requests for a future delivery worker. Production resend returns `403` by default. Enable `VERIFICATION_RESEND_ENABLED=true` only after token issuance, email delivery, queue retention, and shared rate limits are approved. The worker must recheck account eligibility and the current address before issuance. The application bounds attempts by connection source and normalized email in each process.

## S1 current user profile

Send `GET /api/v1/users/me` with the current access token as a Bearer credential. The API derives the account from the validated session and returns only the fields defined by `UserResponse`. Active and pending-verification accounts can read their own profiles. Missing, invalid, expired, rotated, or revoked access tokens return `401` with a Bearer challenge. An otherwise valid token for a suspended or closed account returns `403`. The endpoint limits attempts by connection source and shares the authentication concurrency cap.

Send `PATCH /api/v1/users/me` with a Bearer access token and a JSON body containing at least one of `firstName`, `lastName`, or `phoneNumber`. Omitted fields retain their values. Send `"phoneNumber": null` to clear the phone number. The update applies to the account identified by the session, and the database commits the profile and its audit event together. The audit event records the account and request ID without including edited field values.

## Branch baselines

| Workflow event                                            | Baseline                                                                                                                   |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Feature PR into `dev`                                     | The PR target revision of `dev`, compared with GitHub's proposed merge commit                                              |
| Push to `dev`                                             | The previous integrated revision, compared with the newly merged state                                                     |
| Promotion PR from `dev` to `staging` or push to `staging` | The PR target revision or the previous staging revision on a push                                                          |
| Release PR from `staging` into `main` or push to `main`   | The latest successful deployment in the GitHub `production` environment, resolved to its exact commit and generated bundle |

Before the first production deployment, use the [pinned approved foundation baseline](../../contracts/governance/bootstrap-release.json). Once deployment records exist, a missing successful production baseline fails the release check. The deployment workflow must mark the exact deployed commit successful only after production smoke and health checks pass. Record rollbacks as fresh deployments of the rolled-back commit. Each release report includes the deployment ID, Git SHA, contract version and bundle digest. Archive the report alongside release evidence.

A PR into `main` must preserve the exact staged file tree and show a successful staging deployment for its source commit. All three branches block breaking changes by default. For an intentional break, the CTO must first review and land a compatibility record in the relevant target branch. Put the plan under `docs/decisions/` and add an entry to [compatibility approvals](../../contracts/governance/compatibility-approvals.json) with `target`, `candidateBundleSha256` and `plan` (the repository-relative path). On `dev` and `staging`, set `baseBundleSha256` to the SHA-256 of the protected branch’s generated OpenAPI bundle before the contract change. A policy-only commit can carry that approval because it leaves the baseline bundle identical. For `main`, set `baseCommit` to the exact commit of the production deployment baseline or the pinned initial baseline. The gate reads approvals and the plan from the protected base revision. An approval matches one target, baseline and candidate. A change to the approved contract bytes on either side requires a new approval. Before promoting an intentional break to `main`, land the production approval record through a policy-only promotion from `dev` to `staging` and then to `main`. Sync that revision back into `dev` before promoting the breaking change.

The contract summary lists oasdiff's detected API changes and compatibility result. The `api-contract-report` artifact contains its Markdown summary, machine-readable structural diff and breaking-change findings. Download `verified-openapi-contract` from a successful run on the approved revision for the exact bundled specification and generated declarations checked by CI.

Rendered reference can be built with `pnpm exec redocly build-docs contracts/openapi/openapi.yaml --output /tmp/inveztor-api.html`.
