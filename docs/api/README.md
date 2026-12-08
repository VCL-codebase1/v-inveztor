# Contract governance

The 72-operation [OpenAPI specification](../../contracts/openapi/openapi.yaml) controls HTTP methods, paths, operation IDs, schemas, security and documented responses. The machine-readable [allow-list](../../contracts/governance/approved-endpoints.json) is a separate gate. The implemented Nest routes are the two S0 health operations. Scope subsequent work using the supplied endpoint register and approved sprint planning.

1. Propose the change with a business reason, consumer impact, method and path, schemas, authorization, errors, compatibility and tests.
2. Update the active contract, endpoint registry and affected planning/test matrix entries together.
3. Obtain product and CTO/API governance approval. For breaking changes, document a major-version or staged migration/sunset plan before changing consumers.
4. Run `pnpm openapi:lint`, `pnpm openapi:diff`, `pnpm openapi:generate`, and `pnpm openapi:check`. Commit the generated artifacts with the source. CI compares the submitted contract with both the original release and the Git base revision when present.
5. Frontend developers consume `@v-inveztor/api-client`. The client types come from the contract. Treat returned HTTP errors and transport failures explicitly.
6. Backend developers implement the approved operation in its domain and use the contract types and response validators. Update the expected runtime routes alongside implementation.
7. Run contract, integration and authorization tests before merging. Document endpoints still planned in the register.

oasdiff compares the original release after converting its nullable syntax to the equivalent 3.1 form in a temporary file. The original YAML remains byte-for-byte intact. Explicit Git base comparisons use the supplied active specification.

Rendered reference can be built with `pnpm exec redocly build-docs contracts/openapi/openapi.yaml --output /tmp/inveztor-api.html`. Keep the published reference private until the contract owner approves its audience and access controls.
