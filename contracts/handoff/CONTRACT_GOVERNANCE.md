# Contract governance and endpoint control

## Single source of truth
`openapi/openapi.yaml` is the API source of truth. `governance/approved-endpoints.json` is the approved route allow-list. `governance/endpoint-register.yaml` maps endpoints to sprint sequence and team responsibilities.

## No unregistered endpoints
Developers MUST NOT create a controller route, API gateway route, webhook, internal HTTP endpoint exposed outside the process, or frontend request that is not represented in the approved OpenAPI contract. If a requirement cannot be met by the existing contract:

1. Raise an API change request with business reason, consumer impact, proposed method/path, request/response schemas, permissions, error behaviour and test plan.
2. CTO/API governance reviews architecture, security, consistency, versioning and impact on both teams.
3. Product owner approves the underlying business requirement and scope.
4. Contract owner updates OpenAPI, endpoint register and allow-list in one reviewed PR.
5. Redocly, endpoint registry, Jest and oasdiff checks must pass.
6. The endpoint is assigned to a sprint and added to the sprint board before implementation.

## Enforcement
- `scripts/check-endpoint-registry.mjs` fails if OpenAPI paths/methods/operationIds drift from the approved route allow-list.
- CODEOWNERS requires governance review for contract and register changes. Replace the placeholder with the real GitHub team/account.
- Configure GitHub branch protection: require PR, required status check `contract`, at least one Code Owner approval, and prohibit direct pushes to `main`.
- Protect the allow-list and workflow files with CODEOWNERS and repository permissions.
- The included NestJS Express-adapter test helper (`backend-example/test/route-allowlist.helper.ts`) compares runtime routes to the allow-list. The sample health e2e test calls it after `app.init()`. It rejects unapproved routes during development; set `REQUIRE_ALL_CONTRACT_ROUTES=true` for the final completeness gate. Adapt the helper if the team selects Fastify.
- CI cannot stop an authorised reviewer from approving a deliberate registry change; the branch-protection and review policy is part of enforcement.

## Contract change policy
- Additive optional response properties and new non-breaking operations may be introduced only through the approval process.
- Do not remove/rename paths, methods, operationIds, required request properties or response properties without a versioning/migration decision.
- Use `deprecated: true` and a published sunset/migration date before removal.
- Any breaking change requires explicit CTO approval and a major API version strategy; do not casually edit `/api/v1` consumers in place.

## Route naming
- REST resource nouns, plural collections, kebab-case multiword path segments.
- IDs are opaque UUIDs unless a specific external identifier format is approved.
- Commands that change workflow state are explicit action subresources (`/submit`, `/withdraw`, `/accept`, `/decision`).
- No generic `/execute`, `/process`, `/do`, or catch-all route.

## Internal-only operations
Internal application service methods are not API endpoints and need not appear in OpenAPI. If an internal service is exposed over HTTP, it is an endpoint and must be governed. External webhooks and provider callbacks are deliberately not included until provider selection, signature scheme, replay protection and event catalogue are approved.
