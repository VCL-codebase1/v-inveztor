# 008. Approved S5 bid withdrawal rules

- **Status** — Approved by the contract owner. Implementation awaits merge of this decision.
- **Sprint and operation** — S5, `withdrawBid`, `POST /api/v1/bids/{bidId}/withdraw`.
- **Contract impact** — Business rules for the existing operation. It takes no request body or idempotency key and returns `200` with `BidResponse` on success. The OpenAPI schema and documented status codes already support this decision.
- **Related decisions** — [006. S4 invoice and bid business rules](006-s4-invoice-and-bid-rules.md) and [007. S4 bid tenant selection](007-s4-bid-organization-selection.md).

## Cutoff and eligible states

A bid can transition from `submitted` to `withdrawn` while its invoice is `listed` or `partially_funded`. The cutoff is the committed bid and invoice state at the time of the write. There is no separate clock-based deadline. An invoice in any other state closes the window for a new withdrawal and returns `409`. Bids in `accepted`, `rejected`, or `expired` also return `409`. If acceptance commits first, withdrawal returns `409`.

## Tenant permissions

A valid bearer session and an active `owner`, `admin`, or `finance` membership in the active investor organization that owns the bid are required. Recheck authorization on every request, including retries.

- Return `403` to an active member of the bid-owning investor organization with an insufficient role, to an active member when that investor organization is inactive, or to a caller whose access comes solely from active membership in the invoice-owning organization.
- Return `404` for an unknown bid or for a caller with no active membership in either owning organization.
- Apply the existing bearer session and error envelope rules.

## Retries and audit

An authorized retry against an already `withdrawn` bid returns `200` with the current bid, even if the invoice has since closed. A successful transition and one success audit event commit in the same transaction. Concurrent authorized withdrawals produce one transition and one audit event. The other request returns `200` with the withdrawn bid.

The status change and success audit event are the approved effects for this operation. The audit event uses the existing generic action and request correlation pattern.

## Implementation acceptance checks

- Verify a contract-valid `200` on each eligible invoice state and correlate the response and successful audit event to the request.
- Verify `409` on a closed invoice with a submitted bid and for each ineligible bid state. Cover the case where acceptance commits first.
- Verify `401` for missing or invalid bearer credentials and the `403` and `404` tenant cases above.
- Verify a replay after invoice closure, reauthorization on retry, and one audit event across concurrent withdrawals.
- Verify a failed audit write rolls back the bid status change.
