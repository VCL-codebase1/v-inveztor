# Project-management import guide

## Import the endpoint register

Use `docs/ENDPOINT_REGISTER.csv` as the initial import file for Jira, Linear, ClickUp, Asana or another work tracker. It contains one row per HTTP operation and includes sprint, sequence, method, path, operationId, domain, backend owner, frontend owner, design owner and idempotency requirement.

Recommended mapping:

| CSV field | Project-management field |
|---|---|
| Sprint | Sprint / Milestone |
| Sprint name | Epic / parent group |
| Sequence | Sort order |
| Method + Path | Task title |
| Operation ID | Unique label / external reference |
| Domain | Component / label |
| Backend owner | Backend assignee or subtask owner |
| Frontend owner | Frontend assignee or subtask owner |
| Design owner | Design assignee or subtask owner |
| Idempotency required | Label / acceptance flag |

Do not treat the imported CSV row as the entire implementation task. It is the parent acceptance item for a single operation. Create linked BE, FE, Design and QA/CTO subtasks using `governance/ENDPOINT_TASK_TEMPLATE.md`.

## Suggested board hierarchy

- **Project:** Inveztor V1
- **Epic:** Sprint S0–S8 (or the sprint name)
- **Parent issue:** one approved `operationId`
- **Subtasks:** BE implementation, FE integration, Design, QA/contract tests
- **Dependencies:** point to prerequisite operationIds / tasks

## Sprint capacity

The S1, S2, S4, S5, S6 and S7 groups have 10 operations each. S3 has 7 and S8 has 3 because verification/credit and administrative decisioning carry greater policy risk. S0 is platform foundation. Treat 10 endpoints as a planning batch, not a throughput quota. Estimate complexity and design readiness before commitment; split a batch across calendar sprints when needed.

## Required fields on every parent ticket

- operationId (exact spelling from contract)
- method and path (exact contract values)
- request and response schema names
- authentication and authorization expectations
- success and error status codes
- acceptance criteria and negative tests
- dependencies and product decisions
- BE, FE, Design and QA owners
- contract version / commit hash
