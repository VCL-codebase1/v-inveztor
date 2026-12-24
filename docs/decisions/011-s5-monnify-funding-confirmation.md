# 011. Approved S5 Monnify validation and funding confirmation

- **Status** — The contract owner approved Monnify for validation and approved the reconciled settlement rule. Live funding approval remains pending. `acceptBid` implementation and staging promotion remain on hold.
- **Sprint and operation** — S5, funding confirmation prerequisite for `acceptBid`.
- **Contract impact** — Internal funding confirmation policy under [Decision 010](010-s5-reservation-ledger-and-holds.md). No public API or OpenAPI changes.

## Provider validation

Validate NGN bank transfers through Monnify Reserved Accounts. Verify that a collection can be attributed to the investor organization through its reserved account reference and reconciled to the designated settlement bank account. PostgreSQL remains the source of truth for allocatable investor cash under Decision 010.

Live approval requires written confirmation of support for the investor-funding use case, the approved settlement destination, and access to the bank records needed for reconciliation. A validation result does not authorize real funding credits.

## Event that makes funds available

The qualifying event is a Monnify `SETTLEMENT` verified against provider records and reconciled to a posted, available credit in the approved settlement bank account. Apply the following rules.

1. **Record the collection as pending.** A successful inbound transfer can identify the collection and investor organization. It adds zero to the available ledger balance.
2. **Verify settlement and bank posting.** Use the authenticated `SETTLEMENT` notification to trigger a server-side lookup by `settlementReference`. Require the settlement to include the specific transfer, match the approved destination and currency, and reconcile to a posted, available credit at that destination. A reconciliation job can recover a missed notification using the same provider and bank evidence.
3. **Post one credit per transfer.** Map the reserved account reference to the investor organization's cash account in the settlement currency. Credit the verified net amount attributable to that transfer after provider fees. Deduplicate by provider, live merchant account, and `transactionReference`. Retain the `settlementReference` for audit and batch reconciliation.
4. **Keep incomplete or conflicting evidence pending.** A missing transfer or bank posting, unmatched organization, or discrepancy in destination, currency, or amount requires reconciliation before any credit becomes available.

## Validation evidence for the later implementation review

Demonstrate collection without availability, verified and reconciled credit, a multi-transfer settlement, replay and missed-notification recovery, and pending status when evidence is missing or mismatched.

[Monnify Reserved Accounts](https://developers.monnify.com/docs/collections/recurring-payments/reserved-accounts) · [Webhook event types](https://developers.monnify.com/docs/webhooks/event-types) · [Settlements](https://developers.monnify.com/docs/settlements) · [Reconciliation](https://developers.monnify.com/docs/collections/manage-payments/reconciliation)
