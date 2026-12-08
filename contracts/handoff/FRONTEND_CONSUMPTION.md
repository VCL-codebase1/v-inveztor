# Frontend contract consumption

## Contract-first workflow
1. Generate TypeScript types from `openapi/openapi.yaml`.
2. Import types into the Next.js data layer; do not manually duplicate DTO interfaces.
3. Use the Prism mock server while backend operations are not deployed.
4. Switch `NEXT_PUBLIC_API_BASE_URL` to the integration/staging origin only when that environment is available.
5. Keep UI request/response handling aligned with the actual contract; do not invent a private response shape.

## UI states designers must specify
For every workflow, designs must cover as applicable:
- initial, loading and skeleton state;
- success/complete state;
- empty state;
- field-level and form-level validation errors;
- network error and safe retry;
- unauthorized / expired-session state;
- permission denied state;
- pending / under-review state;
- rejected / information-required state;
- cancelled / expired state;
- duplicate-submit/idempotency feedback for commands;
- responsive desktop/mobile behaviour and accessibility.

## API client
The sample `frontend-example/src/lib/api/client.ts` uses `openapi-fetch` and generated `paths` types. Authentication token handling must be added using the team's approved secure session strategy; do not place long-lived refresh tokens in localStorage. For Next.js, decide whether auth is managed through secure HttpOnly cookies/BFF or a carefully designed token strategy before production.

## Mock limitations
Prism validates requests and generates example/schema-shaped responses. It does not implement persistent application state, permissions, auctions, credit assessment, database transactions or settlement simulation. Use a purpose-built fake backend when designers need multi-step stateful journey demonstrations.
