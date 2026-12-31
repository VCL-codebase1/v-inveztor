# LPO financier flows 5 and 6

30 December 2026 · Frontend

## Preview walkthrough

Enable `FRONTEND_DESIGN_PREVIEW=1` in the frontend development environment. Use synthetic values, including files, PINs and bank details. Reload to reset the simulation.

| Scenario                          | How to reach it                                                                                                                                                                                                                                                                                   |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Flow 5 · verified without history | Open `/lpo/financier/empty`. All 14 sidebar pages keep this account separate. Verification, documents and marketplace listings remain available. The single welcome notification drives both counters.                                                                                            |
| Wallet                            | Choose **Top up**. Try ₦3,000,000 to fund the first opportunity. Tick the failure option to test retry. Successful deposits appear in the balance and recent movements.                                                                                                                           |
| Flow 6 · single bids              | Open `/lpo/financier/opportunities`. Select PO-0041 for a locked bid, PO-0038 for a closed round or PO-0045 for insufficient funds.                                                                                                                                                               |
| Live funding                      | Open `/lpo/financier/opportunities?number=PO-0041&tab=live`. Try a percentage or fixed amount, choose **Beat the best bid**, review the totals and acknowledge the terms. **Auto rivals** simulates competition on this order. For a first bid on PO-0043 choose **Open bidding** and enter 2.5%. |
| Investments                       | Open `/lpo/financier/portfolio?number=PO-0036` for execution. The accepted bids link to PO-0033 for delivery, PO-0031 for overdue accrual and PO-0029 for settlement.                                                                                                                             |
| Payments and reports              | Select a funding debit or settlement description in Wallet or Transactions. Export the current transaction filter or the four investment rows from Reports. Preview PDF shows the report and offers browser printing.                                                                             |
| Profile and verification          | Use **Change** beside the bank, open any of the eight KYC item titles, review the amended agreement in Documents or open a ticket in Support.                                                                                                                                                     |

Deposits and bids persist in memory during navigation. The example hold is 1.5 times the full order value even for partial bids. Replacing a bid reuses the hold. Round controls, rival offers and form feedback are local to their screens. Times are examples. Closing a round does not select a winner or transfer money.

## Contract coverage and missing work

The existing preview gate and server session protect the separate signed-in routes. With the backend configured, select an ID from `/lpo/financier/portfolio/api` or a reference from `/lpo/financier/transactions/api`. The new detail requests use the generated client and validate UUIDs. Both lists cover the whole account. See [existing coverage](./lpo-flow-4-implementation-report.md#verified-financier-flow) for the other reads.

| Area         | Remaining work                                                                                                                                                                          |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Marketplace  | Connect PO-specific ranks, eligibility, deadline events, binding bids, rebids, awards and holds. Invoice bidding and disclosure-backed investment commitments have different semantics. |
| Portfolio    | Link commitments to PO milestones, supplier payments, evidence, buyer acceptance and settlement events. Confirm accrual and platform fee rules.                                         |
| Money        | Connect deposits, retries, withdrawals, reconciliation and event history. The transaction detail read supplies a record only.                                                           |
| Verification | Wire per-item changes, secure document uploads, bank name checks, PIN and OTP verification, legal text and versioned consent. Preview forms do not save credentials or upload files.    |
| Operations   | Persist support tickets and disputes, connect notifications to product events and provide product-scoped reports and exports. CSV and print previews use examples.                      |

The supplied examples disagree on transaction counts. The filters count the actual rows, including both top-ups under funding. The report retains the supplied summary totals. CSV exports use invoice identifiers as shown in the export designs. Extra preview warnings, simulation controls, download and print actions remain visible.

## Verification

Frontend lint, type checking, production build and 56 tests passed. Chrome checks exercised the 14 empty pages and representative details at 1440 and 375 CSS pixels, including bid confirmation, wallet credit, CSV dialogs and the PIN form. No signed-in backend end-to-end test or live write was performed.
