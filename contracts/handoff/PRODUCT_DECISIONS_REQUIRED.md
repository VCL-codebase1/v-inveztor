# Product and policy decisions required before production

This pack intentionally does not invent business or regulatory policy. The endpoints are a stable V1 interface proposal, but the following decisions are release gates and must be recorded in approved product/technical decision records before the affected flows enter production.

## Account and organization policy
- Whether email, phone or both are mandatory; identity uniqueness and account recovery rules.
- Role/permission matrix across vendor, investor, corporate/payer, staff and administrator personas.
- Organization verification requirements, multi-organization membership and ownership transfer.
- Session lifetime, MFA requirements, password policy exceptions and device/session risk controls.

## Verification and credit
- KYC/KYB documents, accepted issuing authorities, document retention and deletion policies.
- Who can review, approve, reject or request more information; appeal and re-submission rules.
- Credit model ownership, input consent, decision explainability, reason codes and manual review policy.
- Whether assessment is user-level, organization-level, product-specific or all three.

## Invoice discounting and invoice factoring models
- Payer/debtor validation and invoice authenticity checks.
- Whether invoice discounting and invoice factoring are separate product journeys, their legal structures, recourse treatment and receivable-assignment requirements.
- Whether bidding is open auction, sealed bid, negotiated offer or another mechanism.
- Who sees bidder identities and competing bid prices.
- Discount-rate representation, fees, tenor, minimum/maximum bid and rounding rules.
- Acceptance window, partial funding, oversubscription, cancellation and dispute scenarios.
- Legal assignment/notice/consent of receivables and recourse/non-recourse treatment.
- Collection and repayment route; what event counts as settlement.

## Purchase-order financing
- Buyer/supplier validation, delivery evidence, drawdown stages and invoice conversion.
- Supplier payout rules, disbursement provider, proof of delivery and cancellation/default handling.

## Rent and salary financing
- Borrower eligibility, employer/landlord verification, repayment schedule, deduction/mandate consent and arrears treatment.
- Product-specific data fields and documents. The current generic application schema is an initial intake surface, not the full underwriting specification.

## Investor commitments and financial engine
- When funds are considered committed, reserved, received, safeguarded, allocated and settled.
- Custody/safeguarding model, bank/PSP provider, account ownership and reconciliation design.
- Ledger chart of accounts, double-entry posting rules, transaction states and compensating entries.
- Platform fee model, fee payer, tax, withholding and fee timing.
- Investor returns, risk disclosures, early exit, refunds, reversals and default allocation.
- Currency support, FX policy, minor units, decimal scale and rounding policy.
- Whether commitments represent binding investment contracts or non-binding indications of interest.

## Regulatory and operations
- Nigerian regulatory perimeter and approvals applicable to the operating legal entity and partners.
- AML/CFT, sanctions screening, suspicious activity escalation and transaction monitoring.
- Privacy notice, consent, data-subject requests, data residency and retention schedule.
- Audit retention, privileged access monitoring, incident response and disaster recovery.
- External webhook catalogue, provider authentication, HMAC/signature verification, timestamp tolerance and replay protection.

**Do not mark a financial workflow production-ready until Product, Legal/Compliance, Finance and Engineering have signed off the applicable decisions.**
