# 010. Approved S5 reservation ledger and hold lifecycle

- **Status** — Approved by the contract owner. The validation provider and confirmation rule are recorded in [Decision 011](011-s5-monnify-funding-confirmation.md). Live funding approval remains pending. Implementation and staging promotion remain on hold.
- **Sprint and operation** — S5, reservation prerequisite for `acceptBid`.
- **Contract impact** — Internal ledger and hold rules. [Decision 009](009-s5-accept-bid-rules.md) governs the existing operation. Public financial account and ledger operations remain scheduled for Sprint 7.

## Authoritative balance

The internal PostgreSQL ledger is the source of truth for allocatable investor cash. Use one active `investor_cash` account per investor organization and currency. Available funds equal the posted cash balance minus active holds. All calculations use exact decimal amounts in the account currency. Pending deposits are excluded.

Post a funding credit only from a confirmed record from the approved bank or payment provider. Use a unique external funding reference so a repeat confirmation creates one credit. Decision 011 defines the reconciled settlement evidence required for a credit. Real funding credits remain blocked until live funding is approved.

## Place a hold

Place one hold for the full bid `offeredAmount`, tied to the bid, invoice, investor cash account, and currency. Serialize concurrent writes that share investor funds or invoice capacity. Verify the account's available funds and the invoice's remaining capacity within the same PostgreSQL transaction that records the hold, allocation, bid and invoice transitions, any competing bid transitions, audit events, and idempotency result.

An offer above remaining invoice capacity returns the existing `409`. Confirmed insufficient available funds returns the existing `422`. If the balance cannot be verified or the hold cannot be confirmed, fail closed with no acceptance effects.

## Consume a hold

Only the authorized disbursement workflow may consume a hold after confirmed disbursement. Post the investor cash debit and mark the hold consumed in one ledger transaction. The debit replaces the hold's reduction of available cash. Keep the disbursed amount allocated to the invoice. A pending or uncertain disbursement keeps the hold active until reconciliation confirms the outcome.

## Release a hold

Release an active hold only through an authorized cancellation or after a confirmed disbursement failure that ends the funding attempt. In one transaction, free the reserved balance, reverse the corresponding invoice allocation, and record the reason in the audit trail.

For an invoice still open for funding, calculate remaining funding from active reservations and amounts already disbursed. Set the invoice to `listed` at zero or `partially_funded` below `faceValue` after the release. A cancelled invoice stays cancelled. Keep the accepted bid as history and retain previously rejected bid states.

Consumption and release are mutually exclusive and safe to retry. Repeating either action produces no extra debit, release, or allocation change. An uncertain disbursement blocks release while it can still complete.

## Expiry

Sprint 5 holds have no automatic expiry. Flag aged holds for operations review. Any release must follow the authorized release rules. A future expiry decision must define its deadline, how it handles in-flight disbursement, and when invoice capacity reopens.
