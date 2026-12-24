# 009. Approved S5 bid acceptance and reservation rules

- **Status** — Approved by the contract owner. The reservation prerequisite and API implementation remain on hold.
- **Sprint and operation** — S5, `acceptBid`, `POST /api/v1/bids/{bidId}/accept`.
- **Contract impact** — Business rules for the existing operation. The bearer requirement, required `Idempotency-Key`, acknowledgement-only request, `200 BidResponse`, and documented error statuses remain as defined in [OpenAPI](../../contracts/openapi/openapi.yaml).
- **Related decisions** — [006. Invoice and bid rules](006-s4-invoice-and-bid-rules.md), [007. Bid tenant selection](007-s4-bid-organization-selection.md), and [008. Bid withdrawal](008-s5-bid-withdrawal-rules.md).

## Eligible states and tenant permissions

Accept a `submitted` bid while its invoice is `listed` or `partially_funded`. Evaluate committed state when writing. There is no separate clock-based deadline. Serialize acceptance with withdrawal. A withdrawal that commits first makes acceptance return `409`. Acceptance that commits first makes withdrawal return `409` under Decision 008. An ineligible bid or invoice returns `409` for a new acceptance.

Require a valid bearer session and an active `owner`, `admin`, or `finance` membership in the active vendor organization that owns the invoice. The organization that owns the bid must be an active investor organization. Return `403` for a caller with active membership in either owning organization who lacks acceptance permission or when an eligible vendor caller's counterparty organization is inactive. This includes investor-only callers. Return `404` for an unknown bid or a caller with no active membership in either owning organization. Apply the existing session and error envelope rules.

## Allocation and invoice state

Allocate the full `offeredAmount` in the invoice currency using exact decimal arithmetic. The cap is the invoice `faceValue`. Remaining capacity is the cap minus committed allocations against the invoice. An offer above remaining capacity returns `409` without any effect. Acceptance never splits or reduces an offer.

A successful acceptance marks the bid `accepted`. Set the invoice to `partially_funded` when reserved allocations total less than the cap and to `funded` when they equal it. These states describe reservation progress. Disbursement and settlement belong to later workflows. Competing submitted bids stay submitted while capacity remains. Once the cap is reached, mark all other submitted bids for that invoice `rejected` and audit the transitions with the successful acceptance.

## Narrow reservation prerequisite

Before implementing the route, review a separate prerequisite for a durable, concurrency-safe hold of the full allocation against the bid-owning investor organization's available funds in the invoice currency. Availability must come from an approved authoritative balance source and account for existing holds. The `faceValue` cap governs invoice capacity. The investor balance independently governs the ability to reserve funds. Use `422` for confirmed insufficient available funds. If the authoritative balance cannot be established or the hold cannot be confirmed, fail closed and leave the bid, invoice, and competing bids untouched.

The prerequisite is limited to the balance and hold capabilities needed for acceptance. Its review must identify the authoritative ledger or provider, how concurrent holds are enforced, how the acceptance remains atomic or has equivalent recoverable guarantees, and which workflow consumes or releases the hold, including any expiry and its effect on allocation and invoice state. [Decision 010](010-s5-reservation-ledger-and-holds.md) approves the PostgreSQL balance source and hold lifecycle. [Decision 011](011-s5-monnify-funding-confirmation.md) approves Monnify for validation and defines the confirmation rule. Live funding approval remains pending. The current bid and invoice storage cannot establish reservable investor funds. A synthetic balance or a bid status change alone cannot stand in for a hold. Public financial-account and ledger operations, payout, and settlement remain outside this slice.

## Retries and acceptance evidence

Scope the key to the authenticated user and operation, with the bid ID and validated body included in the request fingerprint. Reauthorize every request, including replays. An authorized repeat of the same key, bid, and payload replays the original `200` result. Reusing the key for a different valid request returns `409`. A new key for an already accepted bid also returns `409`.

The allocation, reservation, bid and invoice state changes, any competing bid transitions, success audit events, and idempotency result must have one consistent outcome. Correlate audit events to the request. No duplicate, concurrent, or failed attempt may create an extra hold, exceed invoice capacity or available investor funds, or expose a successful acceptance without a durable hold.

The eventual implementation PR must exercise both eligible invoice states, tenant and role boundaries, inactive organizations, exact-cap and over-cap cases, insufficient or unavailable funds, competing bids, authorized replays, failures during persistence, and concurrent acceptance and withdrawal. Run the existing [contract test matrix](../../contracts/governance/test-matrix.yaml) cases against NestJS.

This decision records approval of the rules. Implementation and staging promotion require separate direction.
