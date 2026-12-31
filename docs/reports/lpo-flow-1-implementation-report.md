# LPO Financing vendor preview, Flow 1

Branch `lpo` · 29 December 2026 · S5 `listPurchaseOrders` · uncommitted

## Scope and files

- `apps/frontend/src/app/lpo` and `src/components/lpo` implement the 15 supplied vendor screens. The frontend README explains the local preview flag and URLs.
- `PortalShell` accepts a mobile brand and content class. `ProductNavigation` provides the configurable sidebar and header using the IDF navigation components. Existing IDF layouts retain their defaults.
- The product picker and dashboard data link the supplied SVG to the preview. ZurixAI has LPO-specific FAQ responses.
- `src/lib/lpo-orders.ts` uses the existing typed server client. `tests/lpo.test.ts` covers decimal display, session headers, pagination and denied access.

## Contract, database and security

No contract, runtime coverage, migration or authentication changes. Both routes require the development preview flag. The API view uses the signed-in session, disables response caching and relies on API resource authorization. It forwards the opaque cursor and never falls back to fixtures. All preview actions are local. No real document, money or purchase order writes occur.

## Validation evidence

| Command or check                                                     | Result         | Evidence                                                                                                                                   |
| -------------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm lint`                                                          | PASS           | All four workspace tasks passed                                                                                                            |
| `pnpm typecheck`                                                     | PASS           | Five tasks passed                                                                                                                          |
| `pnpm test`                                                          | PASS           | Includes 38 frontend tests                                                                                                                 |
| `pnpm build`                                                         | PASS           | Three workspace builds passed                                                                                                              |
| `pnpm openapi:lint`, `pnpm openapi:check`, `pnpm openapi:mock:check` | PASS           | Registry, generated files and mock workflow                                                                                                |
| `pnpm openapi:diff`                                                  | FAIL           | Existing required investorOrganizationId on commitments and organizationId on invoice bids. Comparison with the HEAD specification passed. |
| `pnpm format:check`                                                  | FAIL           | Ten unrelated Principal files. Changed files passed targeted Prettier checks.                                                              |
| Chrome smoke checks                                                  | PASS           | 15 desktop pages, approved filter, mark all read, 390px navigation, signed-out redirect                                                    |
| Docker, migrations, seed and `pnpm test:e2e`                         | NOT APPLICABLE | Frontend-only change with no API runtime changes                                                                                           |

## Risks and handoff

Ready for design review. No signed-in backend session was tested. Review the fixture totals before connecting other data sources. The designs show different outstanding amounts across Dashboard and Reports, different notification counts and inconsistent dispute totals. The disbursement filter counts the two matching transactions. The mockup labels four. The supplied art covers the overview screens only. Local dialogs are illustrative and do not implement production workflows.
