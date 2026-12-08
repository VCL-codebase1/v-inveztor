# Release gates

The contract package is a development baseline and API governance framework. It is not a legal, credit, custody, payment-provider or operational sign-off. Before production release, require signed approval for:

- Legal/regulatory operating model and compliance scope.
- KYC/KYB and AML controls.
- Authorization matrix and segregation of duties.
- Credit assessment policy and reasons exposed to customers.
- Financing product-specific data requirements and state machines.
- Invoice debtor verification, bid/offer/acceptance rules and receivable assignment.
- Purchase-order execution and supplier disbursement rules.
- Rent/salary financing repayment and mandate rules.
- Investor disclosures, custody/safeguarding and commitment semantics.
- Chart of accounts, double-entry ledger, fee/tax rules and reconciliation.
- PSP/bank integration contracts, callback security and failure handling.
- Privacy, retention, incident response, backups, disaster recovery, monitoring and access reviews.

Use `docs/PRODUCT_DECISIONS_REQUIRED.md` as the full outstanding decision register. `1.0.0` identifies this initial contract baseline, not permission to treat every workflow as production-approved.
