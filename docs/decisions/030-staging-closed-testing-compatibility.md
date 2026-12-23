# 030. Staging compatibility for closed testing

The CTO approved the following required request fields for closed testing on the V-Inveztor staging environment.

| Operation                    | Newly required field     | Client value                                                   |
| ---------------------------- | ------------------------ | -------------------------------------------------------------- |
| `createInvoiceBid`           | `organizationId`         | UUID of the active investor organization placing the bid       |
| `createInvestmentCommitment` | `investorOrganizationId` | UUID of the active investor organization making the commitment |

The staging baseline is `c68b28e49ce34edccb725ee732f54c2475da828a`. Its OpenAPI bundle SHA-256 is `c4d1ba473b85e9d22a45acfe5fe4fe2ea0201fded760ff0d7b90a1f7be9946e9`. The candidate bundle SHA-256 is `0c5fc63c24f2dc9ce64a792d6b9bcbec42451bca1437e549a1df13d333c9bdd8`, verified at `dev` commit `8a4f55e3c249eeeb380fb8b356b8a6a2819b775a`. Reverify the digests before promotion. This approval applies to these exact bundle bytes and to staging only.

## Client migration

- Refresh generated types from the approved candidate. The checked-in types and Supertest request builders already include both fields. Use the [closed-testing HTTP requests](../deployment/staging-closed-test.http) for manual API checks.
- Select the investor organization explicitly on each request. Use an authorized staging test account with an active owner, admin, or finance membership in that investor organization. Use synthetic staging fixtures and an active session.
- Use the current disclosure version of the staged opportunity for a commitment. Use a distinct idempotency key for every new command. Reuse the same key and payload only to check replay of that command.
- Verify HTTP 201 and the selected investor organization in the response. Verify HTTP 400 when the required field is omitted, HTTP 404 for an unavailable organization or missing active membership, and HTTP 403 for an active membership with an ineligible role, organization type, or organization status. Commitments should return `initiated` and `transactionId: null`.
- Record the exact deployment SHA, request IDs, and test outcomes. Keep credentials and test session tokens in local client configuration outside Git.

The detailed business rules are in [Decision 007](007-s4-bid-organization-selection.md) and [Decision 026](026-s6-create-investment-commitment-rules.md).

## Promotion and recovery

Land the compatibility record and this plan on the protected staging base while leaving its bundled contract unchanged. Then bring that staging history into dev through an approved PR so the promotion satisfies the up-to-date requirement. Verify PR #108’s checks and obtain code-owner approval. After merge, confirm the staging deployment’s migration job, database readiness, frontend HTTPS, and protected API routing before running the test requests.

If deployment or migration fails, pause closed testing and inspect the workflow evidence. Recover through a reviewed revert or forward fix. Verify database compatibility before using an older application image, and keep the PostgreSQL volume. Resume writes only after the deployment and test client versions agree.

Production, real uploads, email delivery, invitation acceptance, scoring and lending decisions, `acceptBid`, Monnify, and live funding remain on hold.
