# LPO Flow 4 implementation report

Branch `lpo` · 30 December 2026 · frontend only

## Scope and entry points

Use the existing development server with `FRONTEND_DESIGN_PREVIEW=1`. The preview gate remains in place for all routes, including authenticated API pages.

- Open `/lpo/purchase-orders` and select a PO number. The ten supplied examples include review, rejection, funding, milestones, delivery and settlement. Filtered empty results offer a reset.
- Use the dashboard for the simulated assessment queue and retry. Principal invitations, applications, document previews, KYC changes, disputes, payments and security dialogs are local simulations. Use synthetic data. Reloading resets the preview.
- Open `/lpo/purchase-orders/api` for authenticated data. Use the header to create a draft. Open a draft to edit, attach an existing document ID or submit. A submitted PO can start a separate financing draft. Open Financing to submit it.
- Authenticated sidebar pages use `/lpo/financing/api`, `/lpo/wallet/api`, `/lpo/transactions/api` and `/lpo/notifications/api`. Only financing is filtered by product, after pagination. Other activity is account-wide. The existing credit assessment page supports purchase order financing.

## Vendor modal preview

The 31 references include two versions of the password dialog. Both use the existing Settings action. This frontend task adds no sprint operations, contracts, migrations, tenant permissions or authenticated calls. Use sample data only. The preview stores changes in memory and does not send invitations, upload evidence, read documents, accept legal terms or move funds on the server.

- On Principals, try ABC, Unity, Sterling, Northern Mills and Apex Trading to see the five lookup outcomes. PrincipalWizard handles invitations, linking, contacts and trade evidence. Use Advance (demo) on the list to simulate approval.
- On the empty dashboard, start a PO to see the principal prerequisite. With an approved buyer, Shell and Application show the manual application. The previewAmounts helper uses the illustrative exchange rate, advance, fee and discount from the design. The local order list retains summary fields only.
- Open PO-0043 for the financing slider, split or withdrawal and PO-0036 for evidence or conversion. OrderDetail and Trading expose the actions from order details and the disbursement from Financing. Split parts are illustrative and create no live rounds.
- Business, General, Money and Actions cover agreement and document views, KYC, support, disputes, CSV copying and downloading, report preview and wallet controls. Ui and the scoped LPO stylesheet share dialog layout and actions. The new lpo-preview tests cover payout math and split rounding.

## Approved operations

| Sprint | Operations                                                                                                                                                                                                                                   |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S2     | listOrganizations                                                                                                                                                                                                                            |
| S5     | listPurchaseOrders, getPurchaseOrder, createPurchaseOrder, updatePurchaseOrder, attachPurchaseOrderDocument, submitPurchaseOrder, createFinancingApplication, listFinancingApplications, getFinancingApplication, submitFinancingApplication |
| S7     | listFinancialAccounts, getAccountBalance, listTransactions, listNotifications                                                                                                                                                                |

No OpenAPI, governance, runtime coverage, database or migration changes. Session tokens stay server-side. API writes use the generated client and backend authorization. The financing request takes organization and currency from the signed-in PO lookup. No live writes were made during verification.

## Coverage gaps

- No approved PO cancellation, buyer platform search or linking, PO-specific bid, milestone evidence approval, delivery acceptance or late settlement operations. Financing withdrawal is separate from PO cancellation.
- The credit assessment contract covers purchase order financing. It does not specify the combined execution capability and buyer eligibility decision shown in the preview.
- No matching dispute, agreement acceptance, verified KYC change request, top-up, withdrawal, bank change, PIN change, signed-in password change or 2FA toggle operations. Account password reset and verification submissions are separate flows.
- Upload intents and document attachment exist. The authenticated form accepts existing IDs. Direct file transfer, the PO document list, live FX quotes and authoritative fee calculations remain unavailable. The principal lookup and assessment choices are simulated. The preview retains vendor data where the supplied investor and vendor screens differ.

## Files

Under `apps/frontend/src`, the LPO route and stylesheet handle routing and styles, including the isolated chat composer. The LPO shell, pages, UI, business, dashboard, general, money, trading and order components implement the designs. Actions, Application and OrderDetail contain preview interactions. ProductNavigation accepts a dynamic header title. ApiActivity, LiveForm and the lpo-orders and lpo-actions libraries handle authenticated requests. Tests are in `apps/frontend/tests/lpo*.test.ts`.

## Validation

| Command or check                                               | Result                                                                                                                                                  |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| pnpm lint, pnpm typecheck, pnpm test, pnpm build               | PASS. Includes 14 LPO tests covering mocked API requests and preview calculations                                                                       |
| pnpm openapi:lint, pnpm openapi:check, pnpm openapi:mock:check | PASS. Three unused-schema warnings                                                                                                                      |
| pnpm format:check                                              | FAIL. Ten unchanged principal portal files                                                                                                              |
| pnpm openapi:diff                                              | FAIL. Existing required fields on invoice bids and investment commitments differ from the release baseline                                              |
| Chrome at 1440px and 375px                                     | Opened vendor dialogs at both widths. Completed link and invite paths on desktop. Checked split, saved advance, NGN/USD switching and local submission. |
| pnpm test:e2e                                                  | NOT RUN. No backend changes. Authenticated end-to-end behavior remains unverified                                                                       |

## Verified financier flow

With the development preview enabled, open `/lpo/financier`. The 14 screens use the supplied Meridian Capital examples. The vendor routes remain at `/lpo` and `/lpo/empty`. Use sample inputs only. The preview has local dialogs and fixed example times. Its transaction filters count five funding entries including both top-ups and two settlements, matching the seven listed rows. The artwork labels the tabs four and three.

Open `/lpo/financier/opportunities/api` with an authenticated session for the separate API views. The sidebar lists these sections under `/lpo/financier/{section}/api`.

| Section        | Contract coverage                                                                                          |
| -------------- | ---------------------------------------------------------------------------------------------------------- |
| profile        | Signed-in user from /users/me                                                                              |
| kyc, documents | Visible verification submissions and associated document IDs. Status applies to the submission as a whole. |
| opportunities  | Purchase-order source filter, current page and detail by opportunity ID                                    |
| portfolio      | Account-wide investment commitments. The list has no product filter or realised returns.                   |
| wallet         | Financial accounts and available and pending balances                                                      |
| transactions   | Account-wide transactions                                                                                  |
| notifications  | Account-wide list and individual mark-read action                                                          |

The API views use the existing server session and generated client. The design preview gate applies to both sets of pages. The invoice bidding contract does not cover PO bids, and an investment commitment requires disclosure acknowledgement. The preview never submits commitments, moves funds, changes security settings or sends support requests. Dashboard analytics, reports, disputes, support and bid history use examples only.

Chrome checks covered all 14 preview pages at 1440 and 375 CSS pixels, including filters, dialogs and unread state. Frontend tests include mocked investor requests and notification updates. No signed-in backend end-to-end run or live writes were performed.

See the [Flows 5 and 6 report](./lpo-flows-5-6-implementation-report.md) for the verified empty account, interactive detail screens and signed-in commitment and transaction reads.
