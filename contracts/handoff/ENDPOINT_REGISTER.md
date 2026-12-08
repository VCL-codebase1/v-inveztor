# Approved Inveztor V1 endpoint register

**Contract version:** 1.0.0  |  **HTTP operations:** 72

This is the approved endpoint catalogue. The machine-enforced source is `governance/approved-endpoints.json`; OpenAPI request/response schemas are in `openapi/openapi.yaml`. Developers must not create routes outside this list.

## S0 — Platform foundation

- `GET /api/v1/health` — **Get API liveness** (`getHealth`; Public)
- `GET /api/v1/health/ready` — **Get API readiness** (`getReadiness`; Public)

## S1 — Identity and user profile

- `POST /api/v1/auth/register` — **Register an account** (`registerAccount`; Public)
- `POST /api/v1/auth/login` — **Authenticate an account** (`login`; Public)
- `POST /api/v1/auth/refresh` — **Refresh an access session** (`refreshSession`; Public)
- `POST /api/v1/auth/logout` — **Revoke the current session** (`logout`; Auth)
- `POST /api/v1/auth/forgot-password` — **Request a password reset** (`requestPasswordReset`; Public)
- `POST /api/v1/auth/reset-password` — **Reset a password** (`resetPassword`; Public)
- `POST /api/v1/auth/verify-email` — **Verify an email address** (`verifyEmail`; Public)
- `POST /api/v1/auth/resend-verification` — **Resend contact verification** (`resendVerification`; Public)
- `GET /api/v1/users/me` — **Get the current user profile** (`getCurrentUser`; Auth)
- `PATCH /api/v1/users/me` — **Update the current user profile** (`updateCurrentUser`; Auth)

## S2 — Sessions and organizations

- `GET /api/v1/users/me/sessions` — **List the current user sessions** (`listMySessions`; Auth)
- `DELETE /api/v1/users/me/sessions/{sessionId}` — **Revoke one of the current user sessions** (`revokeMySession`; Auth)
- `POST /api/v1/organizations` — **Create an organization** (`createOrganization`; Auth)
- `GET /api/v1/organizations` — **List organizations accessible to the user** (`listOrganizations`; Auth)
- `GET /api/v1/organizations/{organizationId}` — **Get organization details** (`getOrganization`; Auth)
- `PATCH /api/v1/organizations/{organizationId}` — **Update organization details** (`updateOrganization`; Auth)
- `GET /api/v1/organizations/{organizationId}/members` — **List organization members** (`listOrganizationMembers`; Auth)
- `POST /api/v1/organizations/{organizationId}/members/invitations` — **Invite a member to an organization** (`inviteOrganizationMember`; Auth)
- `PATCH /api/v1/organizations/{organizationId}/members/{memberId}` — **Update an organization member role** (`updateOrganizationMember`; Auth)
- `DELETE /api/v1/organizations/{organizationId}/members/{memberId}` — **Remove a member from an organization** (`removeOrganizationMember`; Auth)

## S3 — Verification and credit assessment

- `POST /api/v1/verification/submissions` — **Submit KYC or business verification** (`submitVerification`; Auth)
- `GET /api/v1/verification/submissions` — **List verification submissions** (`listVerificationSubmissions`; Auth)
- `GET /api/v1/verification/submissions/{submissionId}` — **Get a verification submission** (`getVerificationSubmission`; Auth)
- `POST /api/v1/verification/document-upload-intents` — **Create a secure document upload intent** (`createDocumentUploadIntent`; Auth)
- `POST /api/v1/credit-assessments` — **Request a credit assessment** (`createCreditAssessment`; Auth)
- `GET /api/v1/credit-assessments` — **List credit assessments** (`listCreditAssessments`; Auth)
- `GET /api/v1/credit-assessments/{assessmentId}` — **Get a credit assessment** (`getCreditAssessment`; Auth)

## S4 — Invoice lifecycle and initial bidding

- `POST /api/v1/invoices` — **Create an invoice record** (`createInvoice`; Auth)
- `GET /api/v1/invoices` — **List invoices visible to the user** (`listInvoices`; Auth)
- `GET /api/v1/invoices/{invoiceId}` — **Get invoice details** (`getInvoice`; Auth)
- `PATCH /api/v1/invoices/{invoiceId}` — **Update a draft invoice** (`updateInvoice`; Auth)
- `POST /api/v1/invoices/{invoiceId}/submit` — **Submit an invoice for review** (`submitInvoice`; Auth)
- `POST /api/v1/invoices/{invoiceId}/documents` — **Attach a document to an invoice** (`attachInvoiceDocument`; Auth)
- `GET /api/v1/invoices/{invoiceId}/documents` — **List invoice documents** (`listInvoiceDocuments`; Auth)
- `GET /api/v1/invoices/{invoiceId}/bids` — **List funding bids on an invoice** (`listInvoiceBids`; Auth)
- `POST /api/v1/invoices/{invoiceId}/bids` — **Place a funding bid on an invoice** (`createInvoiceBid`; Auth · Idempotency-Key)
- `GET /api/v1/bids/{bidId}` — **Get a funding bid** (`getBid`; Auth)

## S5 — Bid decisions, purchase orders and financing intake

- `POST /api/v1/bids/{bidId}/withdraw` — **Withdraw a funding bid** (`withdrawBid`; Auth)
- `POST /api/v1/bids/{bidId}/accept` — **Accept a funding bid** (`acceptBid`; Auth · Idempotency-Key)
- `POST /api/v1/purchase-orders` — **Create a purchase order financing record** (`createPurchaseOrder`; Auth)
- `GET /api/v1/purchase-orders` — **List purchase orders** (`listPurchaseOrders`; Auth)
- `GET /api/v1/purchase-orders/{purchaseOrderId}` — **Get a purchase order** (`getPurchaseOrder`; Auth)
- `PATCH /api/v1/purchase-orders/{purchaseOrderId}` — **Update a draft purchase order** (`updatePurchaseOrder`; Auth)
- `POST /api/v1/purchase-orders/{purchaseOrderId}/submit` — **Submit a purchase order for review** (`submitPurchaseOrder`; Auth)
- `POST /api/v1/purchase-orders/{purchaseOrderId}/documents` — **Attach a document to a purchase order** (`attachPurchaseOrderDocument`; Auth)
- `POST /api/v1/financing-applications` — **Create a financing application** (`createFinancingApplication`; Auth)
- `GET /api/v1/financing-applications` — **List financing applications** (`listFinancingApplications`; Auth)

## S6 — Financing workflows and investor commitments

- `GET /api/v1/financing-applications/{applicationId}` — **Get a financing application** (`getFinancingApplication`; Auth)
- `POST /api/v1/financing-applications/{applicationId}/submit` — **Submit a financing application** (`submitFinancingApplication`; Auth)
- `POST /api/v1/financing-applications/{applicationId}/withdraw` — **Withdraw a financing application** (`withdrawFinancingApplication`; Auth)
- `GET /api/v1/financing-products` — **List enabled financing products** (`listFinancingProducts`; Auth)
- `GET /api/v1/investment-opportunities` — **List published investment opportunities** (`listInvestmentOpportunities`; Auth)
- `GET /api/v1/investment-opportunities/{opportunityId}` — **Get an investment opportunity** (`getInvestmentOpportunity`; Auth)
- `POST /api/v1/investment-opportunities/{opportunityId}/commitments` — **Create an investment commitment instruction** (`createInvestmentCommitment`; Auth · Idempotency-Key)
- `GET /api/v1/investment-commitments` — **List investment commitments** (`listInvestmentCommitments`; Auth)
- `GET /api/v1/investment-commitments/{commitmentId}` — **Get an investment commitment** (`getInvestmentCommitment`; Auth)
- `GET /api/v1/transactions` — **List financial transactions** (`listTransactions`; Auth)

## S7 — Transactions, ledger, notifications and initial administration

- `GET /api/v1/transactions/{transactionId}` — **Get financial transaction details** (`getTransaction`; Auth)
- `POST /api/v1/transactions/{transactionId}/retry` — **Retry an eligible failed transaction** (`retryFailedTransaction`; Auth · Idempotency-Key)
- `GET /api/v1/accounts` — **List financial accounts visible to the user** (`listFinancialAccounts`; Auth)
- `GET /api/v1/accounts/{accountId}/balance` — **Get an account balance** (`getAccountBalance`; Auth)
- `GET /api/v1/accounts/{accountId}/entries` — **List ledger entries** (`listLedgerEntries`; Auth)
- `GET /api/v1/notifications` — **List notifications** (`listNotifications`; Auth)
- `POST /api/v1/notifications/{notificationId}/read` — **Mark a notification as read** (`markNotificationRead`; Auth)
- `GET /api/v1/admin/review-queues` — **List administrative review queues** (`listReviewQueues`; Auth)
- `GET /api/v1/admin/review-queues/{queueItemId}` — **Get an administrative review queue item** (`getReviewQueueItem`; Auth)
- `POST /api/v1/admin/verification-submissions/{submissionId}/decision` — **Approve, reject or request information for verification** (`decideVerificationSubmission`; Auth)

## S8 — Financing decisions, publication and audit

- `POST /api/v1/admin/financing-applications/{applicationId}/decision` — **Approve, reject or request information for financing** (`decideFinancingApplication`; Auth)
- `POST /api/v1/admin/investment-opportunities/{opportunityId}/publish` — **Publish an investment opportunity** (`publishInvestmentOpportunity`; Auth)
- `GET /api/v1/admin/audit-events` — **List audit events** (`listAuditEvents`; Auth)
