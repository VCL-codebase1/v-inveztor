# Endpoint delivery task template

Copy this template for every approved OpenAPI `operationId`.

## Parent issue
- **operationId:** `<exact operationId>`
- **Method / path:** `<exact method and path>`
- **Domain / sprint:** `<domain>` / `<S#>`
- **Contract version / commit:** `1.0.0` / `<commit>`
- **Request schema:** `<schema or none>`
- **Success response:** `<status + schema>`
- **Authentication:** `<public / bearer>`
- **Idempotency:** `<yes/no; key and replay semantics>`
- **Dependencies:** `<operationIds / decisions>`

## Backend subtask
- Controller route exactly matches method/path; no route outside allow-list.
- DTO validation matches the request schema; reject unknown properties.
- Service/use-case and persistence follow the module boundaries.
- Permission, organization isolation, state transition and audit rules are enforced.
- Response status/envelope/schema match the contract.
- Unit, integration and Supertest/Jest contract tests are attached.

## Frontend subtask
- Generate/import types from the approved contract.
- Use the typed API client; do not hand-invent a URL or DTO.
- Implement loading, success, empty, validation, network, auth, permission and conflict states as applicable.
- Do not show an outcome as settled/approved until the API returns that state.
- Add component/integration tests and link screenshots or recording.

## Design subtask
- Persona, journey and operationIds identified.
- Figma screens and component variants are ready.
- Responsive and accessible behaviours are specified.
- State matrix and exact status/validation copy are supplied.
- Design review of implemented UI is complete.
- For API-only operations, record why no new screen is needed and what terminology/workflow review was done.

## QA / CTO acceptance
- Contract lint, route registry and compatibility gates pass.
- Success, validation, authentication, authorization, tenant isolation and not-found cases tested.
- Idempotency/concurrency/audit tests pass where applicable.
- No new undocumented route or unapproved schema drift.
- Product decisions affecting the operation are signed off.
- Evidence and deployment/release note are attached.

## Definition of Done
All applicable subtasks are completed, linked to test evidence, and accepted. A merged controller alone does not close the parent task.
