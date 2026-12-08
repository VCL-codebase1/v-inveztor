# Inveztor API-led sprint delivery plan

## How to use the hierarchy
Sprint scope follows the dependency hierarchy in `governance/sprint-plan.yaml`. The HTTP operation count is a planning unit, not a promise that every endpoint has the same complexity. A sprint may be split if the contract, policy, UX or acceptance criteria are not ready.

### Endpoint-by-endpoint delivery rule
Each sprint board item must reference the operationId from the contract. For each endpoint, create linked tasks:

- **BE:** NestJS route/controller, DTO validation, application service, persistence/migration, authorization, observability and tests.
- **FE:** typed client call, data/query/mutation handling, UI integration, error/loading/empty states and frontend tests.
- **Design:** user journey, wireframes/hi-fi screens, responsive variants, validation copy, state matrix, interaction specs and Figma handoff.
- **QA/CTO:** contract review, test evidence, security/permission review, acceptance and release gate.

### Definition of Ready
- Product requirement and role/persona are clear.
- OperationId and schemas are approved.
- Workflow and state transitions are agreed.
- Design is complete enough for implementation (unless API-only operation with no new user interaction).
- Dependencies and policy decisions are resolved or explicitly accepted as sprint risks.
- Acceptance criteria and negative cases are written.

### Definition of Done
- Backend route matches method/path/status and schema exactly.
- Frontend consumes generated contract types, no hand-invented endpoint or DTO.
- Jest/Supertest and relevant unit/integration tests pass.
- Authorization and organization isolation are tested.
- Financial idempotency/concurrency tests pass where required.
- Designer accepts implemented interaction and state behaviour.
- API docs and examples reflect implementation; CI passes.
- CTO/API owner accepts the operation for staging.

## Sprint targets
See each sprint in the YAML register for exact operationIds and responsibilities. Sprint S1–S7 are approximately 10 HTTP operations each; S3 and S8 are intentionally smaller because verification/credit and administrative decisions carry higher policy and review weight. S0 is foundation work.

## Ceremony
- Sprint planning: select only Definition-of-Ready endpoint groups.
- Daily check-in: backend, frontend and design blockers; identify contract drift immediately.
- Mid-sprint integration: FE tests against real Nest routes where available; otherwise Prism.
- Sprint review: demonstrate user journey, not isolated endpoints only.
- Sprint retrospective: record contract churn, rework, API/UX gaps and test escape defects.


## Designer's sprint commitment

The designer participates in sprint planning and review, not just pre-development handoff. For each user-facing workflow, design must deliver the journey map, screen inventory, Figma components, permission-aware states, responsive/accessibility behaviour, exact UI copy and implementation review. For internal/API-only operations, document why no new screen is needed and review terminology/status presentation where applicable. See `docs/DESIGN_HANDOFF.md`.

## One parent ticket per operation

Create one parent issue for each operationId in the imported CSV. Link four workstreams: backend, frontend, design and QA/CTO. The parent closes only when all applicable subtasks and evidence are complete. Use `governance/ENDPOINT_TASK_TEMPLATE.md`.
