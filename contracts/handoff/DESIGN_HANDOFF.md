# Product design handoff and acceptance guide

The API register is not a screen list. The designer works from the user journey supported by a sprint's `operationId` set and is responsible for ensuring the UI behaviour represents the API lifecycle accurately.

## Design outputs for every user-facing workflow

1. **Journey map:** persona, entry point, prerequisite state, successful path, exception paths and completion state.
2. **Screen inventory:** every screen and modal required by the sprint, linked to the relevant operationIds.
3. **Figma handoff:** named frames, reusable components, auto-layout, responsive breakpoints, typography/spacing tokens and interaction notes.
4. **State matrix:** loading, success, empty, validation error, network error, 401/session expired, 403, 404, conflict, pending review, more information required, rejected, cancelled and expired states as applicable.
5. **Permission matrix:** what each persona can see, create, edit, submit, accept, withdraw, approve or reject. UI visibility never replaces backend authorization.
6. **Content and feedback:** field labels, helper text, validation copy, confirmation copy, status labels, date/currency/amount display and accessible announcements.
7. **Acceptance review:** review the implemented experience against Figma at desktop and mobile sizes; record discrepancies and sign-off.

## What the designer should not do

- Invent a new API operation to make a screen easier. Raise an API change request instead.
- Assume an action succeeded because the user clicked a button. Show the state returned by the server.
- Treat `initiated`, `pending`, `confirmed` or `settled` as synonyms. Financial status language must match the domain lifecycle.
- Display investor returns, fees, risk or eligibility claims that have not been approved by Product, Legal/Compliance and Finance.
- Expose document storage URLs, internal IDs or credit model internals.

## Design task template

For each sprint, create a design task linked to the endpoint tickets and include: persona, operationIds, journey map, screen list, permission states, state matrix, responsive behaviour, Figma link, copy/content review, implementation review and acceptance status.

## Endpoint-to-design mapping

Every endpoint row carries a design owner in `docs/ENDPOINT_REGISTER.csv`. Some operations are predominantly service/administrative operations and may not require a new customer-facing screen. For those, the designer reviews the affected workflow, terminology, status representation or operator experience rather than designing a screen for every HTTP verb.
