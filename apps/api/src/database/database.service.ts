import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { Inject, Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';
import type { components } from '@v-inveztor/contracts';
import {
  type ColumnType,
  Kysely,
  PostgresDialect,
  type Selectable,
  sql,
  type Transaction,
} from 'kysely';
import { Pool } from 'pg';
import { API_ENV, type Environment } from '../config/environment';
import { accessTokenDigest } from '../modules/authentication/credentials';
import { decodeListCursor, encodeListCursor } from './list-cursor';

function normalizeOrganizationName(value: string) {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('und');
}

function compareFinancingAmounts(amount: string, cap: string) {
  const [whole = '', fraction = ''] = amount.split('.');
  const [capWhole = '', capFraction = ''] = cap.split('.');
  // Compare decimal digits at a common scale without floating-point conversion.
  if (whole.length !== capWhole.length) return whole.length - capWhole.length;
  const digits = whole + fraction.padEnd(4, '0');
  const capDigits = capWhole + capFraction.padEnd(4, '0');
  return digits === capDigits ? 0 : digits > capDigits ? 1 : -1;
}

interface RegistrationWrite {
  user: components['schemas']['User'];
  passwordHash: string;
  session: SessionWrite;
  requestId: string;
}

interface SessionWrite {
  id: string;
  user_id: string;
  access_token_digest: string;
  refresh_token_digest: string;
  access_expires_at: Date;
  refresh_expires_at: Date;
  created_at: Date;
  user_agent?: string | null;
  ip_address?: string | null;
  last_seen_at?: Date;
}

interface ApiDatabase {
  foundation_metadata: { key: string; value: string };
  identity_users: {
    id: string;
    email: string;
    phone_number: string | null;
    first_name: string;
    last_name: string;
    password_hash: string;
    status: components['schemas']['User']['status'];
    email_verified: boolean;
    created_at: ColumnType<Date, string, string>;
    updated_at: ColumnType<Date, string, string>;
  };
  identity_sessions: SessionWrite & {
    revoked_at: ColumnType<Date | null, Date | null | undefined, Date | null>;
  };
  identity_refresh_token_history: {
    refresh_token_digest: string;
    session_id: string;
    consumed_at: Date;
  };
  identity_password_reset_requests: {
    id: string;
    user_id: string | null;
    request_id: string;
    requested_at: Date;
    invalidated_at: ColumnType<Date | null, Date | null | undefined, Date | null>;
  };
  identity_password_reset_tokens: {
    token_digest: string;
    password_reset_request_id: string;
    recipient_email_digest: string;
    issued_at: Date;
    expires_at: Date;
    consumed_at: ColumnType<Date | null, Date | null | undefined, Date | null>;
  };
  identity_verification_resend_requests: {
    id: string;
    user_id: string | null;
    request_id: string;
    requested_at: Date;
  };
  identity_email_verification_tokens: {
    token_digest: string;
    user_id: string;
    recipient_email_digest: string;
    issued_at: Date;
    expires_at: Date;
    consumed_at: Date | null;
    invalidated_at: Date | null;
  };
  identity_audit_events: {
    actor_user_id: string;
    target_user_id: string;
    action: string;
    result: string;
    request_id: string;
    occurred_at: Date;
  };
  organizations: {
    id: string;
    legal_name: string;
    legal_name_normalized: string;
    trading_name: string | null;
    type: components['schemas']['Organization']['type'];
    registration_number: string | null;
    status: components['schemas']['Organization']['status'];
    created_at: Date;
    updated_at: Date;
  };
  organization_members: {
    id: string;
    organization_id: string;
    user_id: string;
    role: components['schemas']['OrganizationMember']['role'];
    status: components['schemas']['OrganizationMember']['status'];
    created_at: Date;
    updated_at: Date;
  };
  organization_invitations: {
    id: string;
    organization_id: string;
    email: string;
    role: components['schemas']['Invitation']['role'];
    status: components['schemas']['Invitation']['status'];
    expires_at: Date;
    created_at: Date;
    updated_at: Date;
  };
  verification_documents: {
    id: string;
    owner_user_id: string;
    subject_type: components['schemas']['VerificationSubmission']['subjectType'];
    subject_id: string;
    file_name: string;
    content_type: string;
    size_bytes: number;
    purpose: components['schemas']['DocumentUploadIntentRequest']['purpose'];
    upload_token_digest: string;
    status: components['schemas']['DocumentReference']['status'];
    upload_expires_at: Date;
    created_at: Date;
    updated_at: Date;
  };
  verification_submissions: {
    id: string;
    subject_type: components['schemas']['VerificationSubmission']['subjectType'];
    subject_id: string;
    verification_type: components['schemas']['VerificationSubmission']['verificationType'];
    status: components['schemas']['VerificationSubmission']['status'];
    reason_code: string | null;
    review_reason: string | null;
    notes: string | null;
    created_at: Date;
    updated_at: Date;
  };
  verification_submission_documents: {
    submission_id: string;
    document_id: string;
  };
  credit_assessments: {
    id: string;
    subject_type: components['schemas']['CreditAssessment']['subjectType'];
    subject_id: string;
    purpose: components['schemas']['CreditAssessment']['purpose'];
    application_id: string | null;
    status: components['schemas']['CreditAssessment']['status'];
    outcome: components['schemas']['CreditAssessment']['outcome'];
    reason_codes: string[];
    created_at: Date;
    completed_at: Date | null;
  };
  invoices: {
    id: string;
    organization_id: string;
    invoice_number: string;
    invoice_number_normalized: string;
    debtor_name: string;
    debtor_organization_id: string | null;
    issue_date: string;
    due_date: string;
    face_value: string;
    currency: string;
    status: components['schemas']['Invoice']['status'];
    description: string | null;
    created_at: Date;
    updated_at: Date;
  };
  purchase_orders: {
    id: string;
    organization_id: string;
    purchase_order_number: string;
    purchase_order_number_normalized: string;
    supplier_name: string;
    buyer_name: string;
    issue_date: string;
    expected_delivery_date: string | null;
    order_value: string;
    currency: string;
    status: components['schemas']['PurchaseOrder']['status'];
    description: string | null;
    created_at: Date;
  };
  investment_opportunities: {
    id: string;
    title: string;
    summary: string | null;
    source_type: components['schemas']['InvestmentOpportunity']['sourceType'];
    source_resource_id: string;
    target_amount: string;
    committed_amount: string;
    currency: string;
    indicative_return_rate: string | null;
    disclosure_version: string;
    status: components['schemas']['InvestmentOpportunity']['status'];
    published_at: Date | null;
    closes_at: Date;
  };
  financial_transactions: {
    id: string;
    organization_id: string;
    type: components['schemas']['Transaction']['type'];
    status: components['schemas']['Transaction']['status'];
    amount: string;
    currency: string;
    reference: string;
    created_at: Date;
    completed_at: Date | null;
  };
  investment_commitments: {
    id: string;
    opportunity_id: string;
    investor_organization_id: string;
    amount: string;
    currency: string;
    status: 'initiated';
    acknowledged_disclosure_version: string;
    actor_user_id: string;
    request_id: string;
    created_at: Date;
  };
  investment_commitment_idempotency: {
    user_id: string;
    key_digest: string;
    payload_digest: string;
    commitment_id: string;
    response: ColumnType<components['schemas']['InvestmentCommitment'], string>;
  };
  financing_applications: {
    id: string;
    organization_id: string;
    product_type: components['schemas']['FinancingApplication']['productType'];
    source_resource_id: string;
    requested_amount: string;
    currency: string;
    purpose: ColumnType<string, string>;
    tenor_days: number | null;
    metadata: ColumnType<Record<string, unknown> | null, string | null>;
    status: components['schemas']['FinancingApplication']['status'];
    created_at: Date;
    updated_at: Date;
  };
  purchase_order_documents: {
    purchase_order_id: string;
    document_id: string;
    document_type: components['schemas']['AttachDocumentRequest']['documentType'];
    attached_at: Date;
  };
  invoice_documents: {
    invoice_id: string;
    document_id: string;
    document_type: components['schemas']['AttachDocumentRequest']['documentType'];
    attached_at: Date;
  };
  invoice_bids: {
    id: string;
    invoice_id: string;
    investor_organization_id: string;
    offered_amount: string;
    currency: string;
    discount_rate: string;
    maturity_date: string | null;
    message: string | null;
    status: components['schemas']['Bid']['status'];
    created_at: Date;
  };
  invoice_bid_idempotency: {
    user_id: string;
    key_digest: string;
    payload_digest: string;
    bid_id: string;
  };
}

interface RefreshWrite {
  presentedDigest: string;
  replacementAccessDigest: string;
  replacementRefreshDigest: string;
  accessLifetimeSeconds: number;
  requestId: string;
}

interface PasswordResetWrite {
  tokenDigest: string;
  userId: string;
  passwordHash: string;
  requestId: string;
}

const accountEmailDigest = sql<string>`encode(sha256(convert_to(account.email, 'UTF8')), 'hex')`;

const sessionStatuses = ['active', 'pending_verification'] as const;
const activeSubmissionStatuses = [
  'submitted',
  'under_review',
  'more_information_required',
] as const;
const activeAssessmentStatuses = ['queued', 'in_progress'] as const;
const discoverableInvoiceStatuses = ['listed', 'partially_funded'] as const;
const invoiceMutationRoles = ['owner', 'admin', 'finance'] as const;
const invoiceColumns = [
  'id',
  'organization_id',
  'invoice_number',
  'invoice_number_normalized',
  'debtor_name',
  'debtor_organization_id',
  sql<string>`to_char(i.issue_date, 'YYYY-MM-DD')`.as('issue_date'),
  sql<string>`to_char(i.due_date, 'YYYY-MM-DD')`.as('due_date'),
  'face_value',
  'currency',
  'status',
  'description',
  'created_at',
  'updated_at',
] as const;

const purchaseOrderWriteRoles = ['owner', 'admin', 'finance'] as const;
const purchaseOrderCursorKey = 'purchase_order_list_cursor_key';
const investmentOpportunityCursorKey = 'investment_opportunity_list_cursor_key';
const investmentCommitmentCursorKey = 'investment_commitment_list_cursor_key';
const transactionCursorKey = 'transaction_list_cursor_key';
const investorReadRoles = ['owner', 'admin', 'finance', 'member', 'viewer'] as const;

const investmentCommitmentColumns = [
  'investment_commitments.id',
  'investment_commitments.opportunity_id',
  'investment_commitments.investor_organization_id',
  'investment_commitments.amount',
  'investment_commitments.currency',
  'investment_commitments.status',
  sql<string>`to_char(investment_commitments.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`.as(
    'created_at_iso',
  ),
] as const;

type InvestmentCommitmentRow = Pick<
  Selectable<ApiDatabase['investment_commitments']>,
  'id' | 'opportunity_id' | 'investor_organization_id' | 'amount' | 'currency' | 'status'
> & { created_at_iso: string };

function toInvestmentCommitment(
  row: InvestmentCommitmentRow,
): components['schemas']['InvestmentCommitment'] {
  return {
    id: row.id,
    opportunityId: row.opportunity_id,
    investorOrganizationId: row.investor_organization_id,
    amount: row.amount,
    currency: row.currency,
    status: row.status,
    transactionId: null,
    createdAt: row.created_at_iso,
  };
}

type InvestmentOpportunityRow = Omit<
  Selectable<ApiDatabase['investment_opportunities']>,
  'closes_at' | 'published_at'
> & { closes_at: string };

function toInvestmentOpportunity(
  row: InvestmentOpportunityRow,
): components['schemas']['InvestmentOpportunity'] {
  return {
    id: row.id,
    title: row.title,
    summary: row.summary ?? undefined,
    sourceType: row.source_type,
    sourceResourceId: row.source_resource_id,
    targetAmount: row.target_amount,
    committedAmount: row.committed_amount,
    currency: row.currency,
    indicativeReturnRate: row.indicative_return_rate,
    disclosureVersion: row.disclosure_version,
    status: row.status,
    closesAt: row.closes_at,
  };
}

const financingApplicationCursorKey = 'financing_application_list_cursor_key';
const withdrawableFinancingApplicationStatuses = [
  'draft',
  'submitted',
  'under_review',
  'more_information_required',
] as const;
const financingApplicationWriteRoles = ['owner', 'admin', 'finance'] as const;
const financingApplicationReadRoles = ['owner', 'admin', 'finance', 'member', 'viewer'] as const;
const financingApplicationColumns = [
  'application.id',
  'application.organization_id',
  'application.product_type',
  'application.source_resource_id',
  'application.requested_amount',
  'application.currency',
  'application.tenor_days',
  'application.status',
  'application.updated_at',
  sql<string>`to_char(application.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`.as(
    'created_at',
  ),
] as const;

type FinancingApplicationRow = Omit<
  Selectable<ApiDatabase['financing_applications']>,
  'purpose' | 'metadata' | 'created_at'
> & { created_at: string };

function toFinancingApplication(
  row: FinancingApplicationRow,
): components['schemas']['FinancingApplication'] {
  return {
    id: row.id,
    organizationId: row.organization_id,
    productType: row.product_type,
    sourceResourceId: row.source_resource_id,
    requestedAmount: row.requested_amount,
    currency: row.currency,
    tenorDays: row.tenor_days,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at.toISOString(),
  };
}

const purchaseOrderReadRoles = ['owner', 'admin', 'finance', 'member', 'viewer'] as const;
const purchaseOrderColumns = [
  'purchase_order.id',
  'purchase_order.organization_id',
  'purchase_order.purchase_order_number',
  'purchase_order.supplier_name',
  'purchase_order.buyer_name',
  'purchase_order.order_value',
  'purchase_order.currency',
  'purchase_order.status',
  'purchase_order.description',
  sql<string>`to_char(purchase_order.issue_date, 'YYYY-MM-DD')`.as('issue_date'),
  sql<string | null>`to_char(purchase_order.expected_delivery_date, 'YYYY-MM-DD')`.as(
    'expected_delivery_date',
  ),
  sql<string>`to_char(purchase_order.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`.as(
    'created_at',
  ),
] as const;

type PurchaseOrderRow = Omit<
  Selectable<ApiDatabase['purchase_orders']>,
  'purchase_order_number_normalized' | 'created_at'
> & { created_at: string };

function toPurchaseOrder(row: PurchaseOrderRow): components['schemas']['PurchaseOrder'] {
  return {
    id: row.id,
    organizationId: row.organization_id,
    purchaseOrderNumber: row.purchase_order_number,
    supplierName: row.supplier_name,
    buyerName: row.buyer_name,
    issueDate: row.issue_date,
    expectedDeliveryDate: row.expected_delivery_date,
    orderValue: row.order_value,
    currency: row.currency,
    status: row.status,
    description: row.description,
    createdAt: row.created_at,
  };
}

const createdBidColumns = [
  'invoice_bids.id',
  'invoice_bids.invoice_id',
  'invoice_bids.investor_organization_id',
  'invoice_bids.offered_amount',
  'invoice_bids.currency',
  'invoice_bids.discount_rate',
  sql<string | null>`to_char(invoice_bids.maturity_date, 'YYYY-MM-DD')`.as('maturity_date'),
  'invoice_bids.created_at',
] as const;

type BidRow = Omit<Selectable<ApiDatabase['invoice_bids']>, 'message'>;

function toBid(row: BidRow): components['schemas']['Bid'] {
  return {
    id: row.id,
    invoiceId: row.invoice_id,
    investorOrganizationId: row.investor_organization_id,
    offeredAmount: row.offered_amount,
    currency: row.currency,
    discountRate: row.discount_rate,
    ...(row.maturity_date === null ? {} : { maturityDate: row.maturity_date }),
    status: row.status,
    createdAt: row.created_at.toISOString(),
  };
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === '23505'
  );
}

function decodeOffset(cursor: string | undefined): number | 'bad_cursor' {
  if (cursor === undefined) return 0;
  try {
    return Math.max(0, parseInt(Buffer.from(cursor, 'base64url').toString('utf8'), 10) || 0);
  } catch {
    return 'bad_cursor';
  }
}

function contractUser(
  user: Omit<Selectable<ApiDatabase['identity_users']>, 'password_hash'>,
): components['schemas']['User'] {
  return {
    id: user.id,
    email: user.email,
    phoneNumber: user.phone_number,
    firstName: user.first_name,
    lastName: user.last_name,
    status: user.status,
    emailVerified: user.email_verified,
    createdAt: user.created_at.toISOString(),
    updatedAt: user.updated_at.toISOString(),
  };
}

@Injectable()
export class DatabaseService implements OnApplicationShutdown {
  private readonly db: Kysely<ApiDatabase>;
  private readonly documentUploadBaseUrl: string;

  constructor(@Inject(API_ENV) config: Environment) {
    this.documentUploadBaseUrl = config.DOCUMENT_UPLOAD_BASE_URL;
    const pool = new Pool({
      connectionString: config.DATABASE_URL,
      max: 10,
      connectionTimeoutMillis: 1500,
      statement_timeout: 1500,
      query_timeout: 2000,
    });
    const logger = new Logger(DatabaseService.name);
    pool.on('error', (error) =>
      logger.warn({ event: 'database_pool_error', errorType: error.name }),
    );
    this.db = new Kysely({ dialect: new PostgresDialect({ pool }) });
  }

  async checkReadiness(): Promise<void> {
    await sql`select 1 from public.foundation_metadata limit 1`.execute(this.db);
  }

  async createRegisteredAccount(registration: RegistrationWrite): Promise<boolean> {
    const { user } = registration;
    return this.db.transaction().execute(async (transaction) => {
      const inserted = await transaction
        .insertInto('identity_users')
        .values({
          id: user.id,
          email: user.email,
          phone_number: user.phoneNumber ?? null,
          first_name: user.firstName,
          last_name: user.lastName,
          password_hash: registration.passwordHash,
          status: user.status,
          email_verified: user.emailVerified,
          created_at: user.createdAt,
          updated_at: user.updatedAt,
        })
        .onConflict((conflict) => conflict.column('email').doNothing())
        .returning('id')
        .executeTakeFirst();
      if (!inserted) return false;

      await this.insertSession(
        transaction,
        registration.session,
        'account.registered',
        registration.requestId,
      );
      return true;
    });
  }

  async findLoginAccount(email: string) {
    return this.db
      .selectFrom('identity_users')
      .select(['id', 'password_hash as passwordHash'])
      .where('email', '=', email)
      .where('status', 'in', sessionStatuses)
      .executeTakeFirst();
  }

  async createLoginSession(
    session: SessionWrite,
    passwordHash: string,
    requestId: string,
  ): Promise<components['schemas']['User'] | undefined> {
    return this.db.transaction().execute(async (transaction) => {
      // A password reset or status change after verification must invalidate this attempt.
      const user = await transaction
        .selectFrom('identity_users')
        .select([
          'id',
          'email',
          'phone_number',
          'first_name',
          'last_name',
          'status',
          'email_verified',
          'created_at',
          'updated_at',
        ])
        .where('id', '=', session.user_id)
        .where('password_hash', '=', passwordHash)
        .where('status', 'in', sessionStatuses)
        .forUpdate()
        .executeTakeFirst();
      if (!user) return undefined;

      await this.insertSession(transaction, session, 'account.logged_in', requestId);
      return contractUser(user);
    });
  }

  private async insertSession(
    transaction: Transaction<ApiDatabase>,
    session: SessionWrite,
    action: 'account.registered' | 'account.logged_in',
    requestId: string,
  ): Promise<void> {
    await transaction
      .insertInto('identity_sessions')
      .values({
        ...session,
        last_seen_at: session.last_seen_at ?? session.created_at,
        user_agent: session.user_agent ?? null,
        ip_address: session.ip_address ?? null,
      })
      .execute();
    await transaction
      .insertInto('identity_audit_events')
      .values({
        actor_user_id: session.user_id,
        target_user_id: session.user_id,
        action,
        result: 'success',
        request_id: requestId,
        occurred_at: session.created_at,
      })
      .execute();
  }

  async rotateRefreshSession(
    rotation: RefreshWrite,
  ): Promise<{ user: components['schemas']['User']; expiresIn: number } | undefined> {
    return this.db.transaction().execute(async (transaction) => {
      const candidate = await this.findRefreshSession(transaction, rotation.presentedDigest);
      if (!candidate) return undefined;

      // Lock the account before the session so account-state changes serialize with rotation.
      const user = await transaction
        .selectFrom('identity_users')
        .select([
          'id',
          'email',
          'phone_number',
          'first_name',
          'last_name',
          'status',
          'email_verified',
          'created_at',
          'updated_at',
        ])
        .where('id', '=', candidate.user_id)
        .forUpdate()
        .executeTakeFirst();
      if (!user) return undefined;

      const session = await transaction
        .selectFrom('identity_sessions')
        .select(['id', 'refresh_token_digest', 'refresh_expires_at', 'revoked_at'])
        .where('id', '=', candidate.id)
        .where('user_id', '=', user.id)
        .forUpdate()
        .executeTakeFirst();
      const now = new Date();
      if (!session || session.revoked_at || session.refresh_expires_at <= now) return undefined;

      // A candidate was found by an exact current or previously consumed digest.
      if (session.refresh_token_digest !== rotation.presentedDigest) {
        await transaction
          .updateTable('identity_sessions')
          .set({ revoked_at: now })
          .where('id', '=', session.id)
          .execute();
        // Finish the transaction before the HTTP layer rejects the replay.
        await this.recordIdentityEvent(
          transaction,
          user.id,
          rotation.requestId,
          now,
          'session.refresh_reused',
          'revoked',
        );
        return undefined;
      }

      if (!sessionStatuses.some((status) => status === user.status)) return undefined;
      const remaining = Math.floor(
        (session.refresh_expires_at.getTime() - now.getTime() - 1) / 1000,
      );
      const expiresIn = Math.min(rotation.accessLifetimeSeconds, remaining);
      if (expiresIn < 1) return undefined;

      await transaction
        .insertInto('identity_refresh_token_history')
        .values({
          refresh_token_digest: rotation.presentedDigest,
          session_id: session.id,
          consumed_at: now,
        })
        .execute();
      await transaction
        .updateTable('identity_sessions')
        .set({
          access_token_digest: rotation.replacementAccessDigest,
          refresh_token_digest: rotation.replacementRefreshDigest,
          access_expires_at: new Date(now.getTime() + expiresIn * 1000),
        })
        .where('id', '=', session.id)
        .execute();
      await this.recordIdentityEvent(
        transaction,
        user.id,
        rotation.requestId,
        now,
        'session.refreshed',
        'success',
      );
      return { user: contractUser(user), expiresIn };
    });
  }

  private async findRefreshSession(transaction: Transaction<ApiDatabase>, digest: string) {
    const current = await transaction
      .selectFrom('identity_sessions')
      .select(['id', 'user_id'])
      .where('refresh_token_digest', '=', digest)
      .executeTakeFirst();
    return (
      current ??
      (await transaction
        .selectFrom('identity_refresh_token_history as history')
        .innerJoin('identity_sessions as session', 'session.id', 'history.session_id')
        .select(['session.id', 'session.user_id'])
        .where('history.refresh_token_digest', '=', digest)
        .executeTakeFirst())
    );
  }

  private async recordIdentityEvent(
    transaction: Transaction<ApiDatabase>,
    userId: string,
    requestId: string,
    now: Date,
    action:
      | 'session.refreshed'
      | 'session.refresh_reused'
      | 'session.logged_out'
      | 'user.profile_updated'
      | 'investment.commitment_created',
    result: 'revoked' | 'success',
  ): Promise<void> {
    await transaction
      .insertInto('identity_audit_events')
      .values({
        actor_user_id: userId,
        target_user_id: userId,
        action,
        result,
        request_id: requestId,
        occurred_at: now,
      })
      .execute();
  }

  async findAccessSessionUser(
    accessDigest: string,
  ): Promise<components['schemas']['User'] | 'forbidden' | undefined> {
    const account = await this.db
      .selectFrom('identity_sessions as session')
      .innerJoin('identity_users as account', 'account.id', 'session.user_id')
      .select([
        'account.id',
        'account.email',
        'account.phone_number',
        'account.first_name',
        'account.last_name',
        'account.status',
        'account.email_verified',
        'account.created_at',
        'account.updated_at',
      ])
      .where('session.access_token_digest', '=', accessDigest)
      .where('session.revoked_at', 'is', null)
      .where('session.access_expires_at', '>', sql<Date>`clock_timestamp()`)
      .executeTakeFirst();
    if (!account) return undefined;
    if (!sessionStatuses.some((status) => status === account.status)) return 'forbidden';
    return contractUser(account);
  }

  async revokeAccessSession(
    accessDigest: string,
    requestId: string,
  ): Promise<'revoked' | 'forbidden' | 'unauthorized'> {
    return this.db.transaction().execute(async (transaction) => {
      const locked = await this.lockAccessSession(transaction, accessDigest);
      if (!locked) return 'unauthorized';
      const { user, session, now } = locked;
      if (!sessionStatuses.some((status) => status === user.status)) return 'forbidden';

      await transaction
        .updateTable('identity_sessions')
        .set({ revoked_at: now })
        .where('id', '=', session.id)
        .execute();
      await this.recordIdentityEvent(
        transaction,
        user.id,
        requestId,
        now,
        'session.logged_out',
        'success',
      );
      return 'revoked';
    });
  }

  async updateAccessSessionUser(
    accessDigest: string,
    changes: components['schemas']['UpdateUserRequest'],
    requestId: string,
  ): Promise<components['schemas']['User'] | 'unauthorized' | 'forbidden'> {
    return this.db.transaction().execute(async (transaction) => {
      const locked = await this.lockAccessSession(transaction, accessDigest);
      if (!locked) return 'unauthorized';
      const { user, now } = locked;
      if (!sessionStatuses.some((status) => status === user.status)) return 'forbidden';

      const updated = await transaction
        .updateTable('identity_users')
        .set({
          first_name: changes.firstName,
          last_name: changes.lastName,
          phone_number: changes.phoneNumber,
          updated_at: now.toISOString(),
        })
        .where('id', '=', user.id)
        .returning([
          'id',
          'email',
          'phone_number',
          'first_name',
          'last_name',
          'status',
          'email_verified',
          'created_at',
          'updated_at',
        ])
        .executeTakeFirstOrThrow();

      await this.recordIdentityEvent(
        transaction,
        user.id,
        requestId,
        now,
        'user.profile_updated',
        'success',
      );
      return contractUser(updated);
    });
  }

  private async lockAccessSession(transaction: Transaction<ApiDatabase>, accessDigest: string) {
    const candidate = await transaction
      .selectFrom('identity_sessions')
      .select(['id', 'user_id'])
      .where('access_token_digest', '=', accessDigest)
      .executeTakeFirst();
    if (!candidate) return undefined;

    // Use the same lock order as refresh and recheck the digest after taking the locks.
    const user = await transaction
      .selectFrom('identity_users')
      .select(['id', 'status'])
      .where('id', '=', candidate.user_id)
      .forUpdate()
      .executeTakeFirst();
    if (!user) return undefined;

    const session = await transaction
      .selectFrom('identity_sessions')
      .select(['id', 'access_expires_at', 'revoked_at'])
      .where('id', '=', candidate.id)
      .where('user_id', '=', user.id)
      .where('access_token_digest', '=', accessDigest)
      .forUpdate()
      .executeTakeFirst();
    const now = new Date();
    if (!session || session.revoked_at || session.access_expires_at <= now) return undefined;
    return { user, session, now };
  }

  async queuePasswordResetRequest(id: string, email: string, requestId: string): Promise<void> {
    // Both outcomes take the same insert path. Only an eligible account gets a delivery target.
    await this.db
      .insertInto('identity_password_reset_requests')
      .values(({ selectFrom }) => ({
        id,
        user_id: selectFrom('identity_users')
          .select('id')
          .where('email', '=', email)
          .where('status', '=', 'active')
          .where('email_verified', '=', true),
        request_id: requestId,
        requested_at: new Date(),
      }))
      .execute();
  }

  async findPasswordResetTarget(tokenDigest: string) {
    return this.db
      .selectFrom('identity_password_reset_tokens as token')
      .innerJoin(
        'identity_password_reset_requests as request',
        'request.id',
        'token.password_reset_request_id',
      )
      .innerJoin('identity_users as account', 'account.id', 'request.user_id')
      .select('account.id as userId')
      .where('token.recipient_email_digest', '=', accountEmailDigest)
      .where('token.token_digest', '=', tokenDigest)
      .where('token.consumed_at', 'is', null)
      .where('token.issued_at', '<=', sql<Date>`clock_timestamp()`)
      .where('token.expires_at', '>', sql<Date>`clock_timestamp()`)
      .where('request.invalidated_at', 'is', null)
      .where('account.status', '=', 'active')
      .where('account.email_verified', '=', true)
      .executeTakeFirst();
  }

  async consumePasswordResetToken(reset: PasswordResetWrite): Promise<boolean> {
    return this.db.transaction().execute(async (transaction) => {
      // Account-first locking serializes reset with login, refresh, logout and other resets.
      const account = await transaction
        .selectFrom('identity_users as account')
        .select(['account.id', accountEmailDigest.as('recipientEmailDigest')])
        .where('account.id', '=', reset.userId)
        .where('account.status', '=', 'active')
        .where('account.email_verified', '=', true)
        .forUpdate()
        .executeTakeFirst();
      if (!account) return false;

      const { now } = await transaction
        .selectNoFrom(sql<Date>`clock_timestamp()`.as('now'))
        .executeTakeFirstOrThrow();
      const requests = transaction
        .selectFrom('identity_password_reset_requests')
        .select('id')
        .where('user_id', '=', account.id)
        .where('invalidated_at', 'is', null);

      const token = await transaction
        .updateTable('identity_password_reset_tokens')
        .set({ consumed_at: now })
        .where('token_digest', '=', reset.tokenDigest)
        .where('recipient_email_digest', '=', account.recipientEmailDigest)
        .where('password_reset_request_id', 'in', requests)
        .where('consumed_at', 'is', null)
        .where('issued_at', '<=', now)
        .where('expires_at', '>', now)
        .returning('password_reset_request_id')
        .executeTakeFirst();
      if (!token) return false;

      await transaction
        .updateTable('identity_users')
        .set({ password_hash: reset.passwordHash, updated_at: now.toISOString() })
        .where('id', '=', account.id)
        .execute();
      await transaction
        .updateTable('identity_sessions')
        .set({ revoked_at: now })
        .where('user_id', '=', account.id)
        .where('revoked_at', 'is', null)
        .execute();
      await transaction
        .updateTable('identity_password_reset_requests')
        .set({ invalidated_at: now })
        .where('user_id', '=', account.id)
        .where('invalidated_at', 'is', null)
        .where('id', '!=', token.password_reset_request_id)
        .execute();
      await transaction
        .insertInto('identity_audit_events')
        .values({
          actor_user_id: account.id,
          target_user_id: account.id,
          action: 'account.password_reset',
          result: 'success',
          request_id: reset.requestId,
          occurred_at: now,
        })
        .execute();
      return true;
    });
  }

  async consumeEmailVerificationToken(tokenDigest: string, requestId: string): Promise<boolean> {
    return this.db.transaction().execute(async (transaction) => {
      const candidate = await transaction
        .selectFrom('identity_email_verification_tokens')
        .select('user_id')
        .where('token_digest', '=', tokenDigest)
        .where('consumed_at', 'is', null)
        .where('invalidated_at', 'is', null)
        .executeTakeFirst();
      if (!candidate) return false;

      // Account-first locking also serializes completion with password reset and session changes.
      const account = await transaction
        .selectFrom('identity_users as account')
        .select(['account.id', accountEmailDigest.as('recipientEmailDigest')])
        .where('account.id', '=', candidate.user_id)
        .where('account.status', '=', 'pending_verification')
        .where('account.email_verified', '=', false)
        .forUpdate()
        .executeTakeFirst();
      if (!account) return false;

      const { now } = await transaction
        .selectNoFrom(sql<Date>`clock_timestamp()`.as('now'))
        .executeTakeFirstOrThrow();
      const consumed = await transaction
        .updateTable('identity_email_verification_tokens')
        .set({ consumed_at: now })
        .where('token_digest', '=', tokenDigest)
        .where('user_id', '=', account.id)
        .where('recipient_email_digest', '=', account.recipientEmailDigest)
        .where('consumed_at', 'is', null)
        .where('invalidated_at', 'is', null)
        .where('issued_at', '<=', now)
        .where('expires_at', '>', now)
        .returning('token_digest')
        .executeTakeFirst();
      if (!consumed) return false;

      await transaction
        .updateTable('identity_users')
        .set({ email_verified: true, status: 'active', updated_at: now.toISOString() })
        .where('id', '=', account.id)
        .execute();
      await transaction
        .updateTable('identity_email_verification_tokens')
        .set({ invalidated_at: now })
        .where('user_id', '=', account.id)
        .where('consumed_at', 'is', null)
        .where('invalidated_at', 'is', null)
        .execute();
      await transaction
        .insertInto('identity_audit_events')
        .values({
          actor_user_id: account.id,
          target_user_id: account.id,
          action: 'account.email_verified',
          result: 'success',
          request_id: requestId,
          occurred_at: now,
        })
        .execute();
      return true;
    });
  }

  async queueVerificationResend(id: string, email: string, requestId: string): Promise<void> {
    // Use the same insert for every request and attach only a pending account.
    await this.db
      .insertInto('identity_verification_resend_requests')
      .values(({ selectFrom }) => ({
        id,
        user_id: selectFrom('identity_users')
          .select('id')
          .where('email', '=', email)
          .where('status', '=', 'pending_verification')
          .where('email_verified', '=', false),
        request_id: requestId,
        requested_at: new Date(),
      }))
      .execute();
  }

  async listCurrentUserSessions(authorization: string | undefined, cursor?: string, limit = 20) {
    const accessDigest = accessTokenDigest(authorization);
    if (!accessDigest) return 'unauthorized' as const;
    const locked = await this.db
      .transaction()
      .execute(async (tx) => this.lockAccessSession(tx, accessDigest));
    if (!locked) return 'unauthorized';
    if (!sessionStatuses.some((status) => status === locked.user.status)) return 'forbidden';
    const now = locked.now;
    let offset = 0;
    if (cursor) {
      try {
        offset = Math.max(0, parseInt(Buffer.from(cursor, 'base64url').toString('utf8'), 10) || 0);
      } catch {
        return 'bad_cursor';
      }
    }
    const rows = await this.db
      .selectFrom('identity_sessions')
      .select([
        'id',
        'user_agent',
        'ip_address',
        'created_at',
        'last_seen_at',
        'access_token_digest',
      ])
      .where('user_id', '=', locked.user.id)
      .where('revoked_at', 'is', null)
      .where('refresh_expires_at', '>', now)
      .orderBy('created_at', 'desc')
      .orderBy('id', 'desc')
      .limit(limit + 1)
      .offset(offset)
      .execute();
    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore
      ? Buffer.from(String(offset + limit), 'utf8').toString('base64url')
      : null;
    return {
      sessions: pageRows.map((r) => ({
        id: r.id,
        userAgent: r.user_agent ?? null,
        ipAddress: r.ip_address ?? null,
        createdAt: r.created_at.toISOString(),
        lastSeenAt: (r.last_seen_at ?? r.created_at).toISOString(),
        current: r.access_token_digest === accessDigest,
      })),
      page: { nextCursor, hasMore },
    };
  }

  async revokeCurrentUserSession(
    authorization: string | undefined,
    sessionId: string,
    requestId: string,
  ) {
    const accessDigest = accessTokenDigest(authorization);
    if (!accessDigest) return 'unauthorized' as const;
    return this.db.transaction().execute(async (tx) => {
      const locked = await this.lockAccessSession(tx, accessDigest);
      if (!locked) return 'unauthorized';
      const { user, now } = locked;
      if (!sessionStatuses.some((status) => status === user.status)) return 'forbidden';
      const target = await tx
        .selectFrom('identity_sessions')
        .select(['id', 'revoked_at', 'refresh_expires_at'])
        .where('id', '=', sessionId)
        .where('user_id', '=', user.id)
        .forUpdate()
        .executeTakeFirst();
      if (!target || target.refresh_expires_at <= now) return 'not_found';
      if (target.revoked_at) return 'conflict';
      await tx
        .updateTable('identity_sessions')
        .set({ revoked_at: now })
        .where('id', '=', target.id)
        .execute();
      await this.recordIdentityEvent(tx, user.id, requestId, now, 'session.logged_out', 'success');
      return 'revoked';
    });
  }

  private async hasVisibleOrganizationNameConflict(
    tx: Transaction<ApiDatabase>,
    userId: string,
    normalizedName: string,
    excludeOrganizationId?: string,
  ) {
    const duplicate = await tx
      .selectFrom('organization_members as m')
      .innerJoin('organizations as o', 'o.id', 'm.organization_id')
      .select('o.id')
      .where('m.user_id', '=', userId)
      .where('m.status', '=', 'active')
      .where('o.legal_name_normalized', '=', normalizedName)
      .$if(excludeOrganizationId !== undefined, (qb) =>
        qb.where('o.id', '!=', excludeOrganizationId!),
      )
      .executeTakeFirst();
    return duplicate !== undefined;
  }

  async createOrganization(
    authorization: string | undefined,
    input: components['schemas']['CreateOrganizationRequest'],
    requestId: string,
  ) {
    const accessDigest = accessTokenDigest(authorization);
    if (!accessDigest) return 'unauthorized' as const;
    return this.db.transaction().execute(async (tx) => {
      const locked = await this.lockAccessSession(tx, accessDigest);
      if (!locked) return 'unauthorized' as const;
      const { user, now } = locked;
      if (!sessionStatuses.some((status) => status === user.status)) return 'forbidden' as const;
      const legalNameNormalized = normalizeOrganizationName(input.legalName);
      if (await this.hasVisibleOrganizationNameConflict(tx, user.id, legalNameNormalized)) {
        return 'conflict' as const;
      }
      const orgId = randomUUID();
      const memberId = randomUUID();
      const org = {
        id: orgId,
        legal_name: input.legalName,
        legal_name_normalized: legalNameNormalized,
        trading_name: input.tradingName ?? null,
        type: input.type,
        registration_number: input.registrationNumber ?? null,
        status: 'pending_verification' as const,
        created_at: now,
        updated_at: now,
      };
      await tx.insertInto('organizations').values(org).execute();
      await tx
        .insertInto('organization_members')
        .values({
          id: memberId,
          organization_id: orgId,
          user_id: user.id,
          role: 'owner',
          status: 'active',
          created_at: now,
          updated_at: now,
        })
        .execute();
      await tx
        .insertInto('identity_audit_events')
        .values({
          actor_user_id: user.id,
          target_user_id: user.id,
          action: 'organization.created',
          result: 'success',
          request_id: requestId,
          occurred_at: now,
        })
        .execute();
      return { organization: this.toOrganization(org) };
    });
  }

  private toOrganization(row: {
    id: string;
    legal_name: string;
    trading_name: string | null;
    type: components['schemas']['Organization']['type'];
    registration_number: string | null;
    status: components['schemas']['Organization']['status'];
    created_at: Date;
    updated_at: Date;
  }): components['schemas']['Organization'] {
    return {
      id: row.id,
      legalName: row.legal_name,
      tradingName: row.trading_name ?? null,
      type: row.type,
      registrationNumber: row.registration_number ?? null,
      status: row.status,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    };
  }
  private toMember(row: {
    id: string;
    user_id: string;
    email: string;
    role: components['schemas']['OrganizationMember']['role'];
    status: components['schemas']['OrganizationMember']['status'];
    created_at: Date;
  }): components['schemas']['OrganizationMember'] {
    return {
      id: row.id,
      userId: row.user_id,
      email: row.email,
      role: row.role,
      status: row.status,
      createdAt: row.created_at.toISOString(),
    };
  }
  private toInvitation(row: {
    id: string;
    email: string;
    role: components['schemas']['Invitation']['role'];
    status: components['schemas']['Invitation']['status'];
    expires_at: Date;
  }): components['schemas']['Invitation'] {
    return {
      id: row.id,
      email: row.email,
      role: row.role,
      status: row.status,
      expiresAt: row.expires_at.toISOString(),
    };
  }

  async listOrganizations(authorization: string | undefined, cursor?: string, limit = 20) {
    const accessDigest = accessTokenDigest(authorization);
    if (!accessDigest) return 'unauthorized' as const;
    const locked = await this.db
      .transaction()
      .execute(async (tx) => this.lockAccessSession(tx, accessDigest));
    if (!locked) return 'unauthorized' as const;
    if (!sessionStatuses.some((status) => status === locked.user.status))
      return 'forbidden' as const;
    let offset = 0;
    if (cursor) {
      try {
        offset = Math.max(0, parseInt(Buffer.from(cursor, 'base64url').toString('utf8'), 10) || 0);
      } catch {
        return 'bad_cursor' as const;
      }
    }
    const rows = await this.db
      .selectFrom('organizations as o')
      .innerJoin('organization_members as m', 'm.organization_id', 'o.id')
      .select([
        'o.id',
        'o.legal_name',
        'o.trading_name',
        'o.type',
        'o.registration_number',
        'o.status',
        'o.created_at',
        'o.updated_at',
      ])
      .where('m.user_id', '=', locked.user.id)
      .where('m.status', '=', 'active')
      .orderBy('o.created_at', 'desc')
      .orderBy('o.id', 'desc')
      .limit(limit + 1)
      .offset(offset)
      .execute();
    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    return {
      organizations: pageRows.map((r) => this.toOrganization(r)),
      page: {
        nextCursor: hasMore
          ? Buffer.from(String(offset + limit), 'utf8').toString('base64url')
          : null,
        hasMore,
      },
    };
  }

  private async requireOrgAccess(
    tx: Transaction<ApiDatabase>,
    authorization: string | undefined,
    organizationId: string,
    roles?: string[],
    lockAccess = false,
  ) {
    const accessDigest = accessTokenDigest(authorization);
    if (!accessDigest) return { error: 'unauthorized' as const };
    const locked = await this.lockAccessSession(tx, accessDigest);
    if (!locked) return { error: 'unauthorized' as const };
    const { user, now } = locked;
    if (!sessionStatuses.some((status) => status === user.status))
      return { error: 'forbidden' as const };
    const org = await tx
      .selectFrom('organizations')
      .selectAll()
      .where('id', '=', organizationId)
      .$if(lockAccess, (query) => query.forShare())
      .executeTakeFirst();
    if (!org) return { error: 'not_found' as const };
    const membership = await tx
      .selectFrom('organization_members')
      .selectAll()
      .where('organization_id', '=', organizationId)
      .where('user_id', '=', user.id)
      .where('status', '=', 'active')
      .$if(lockAccess, (query) => query.forShare())
      .executeTakeFirst();
    if (!membership) return { error: 'not_found' as const }; // hide existence
    if (roles && !roles.includes(membership.role)) return { error: 'forbidden' as const };
    return { user, now, org, membership };
  }

  async getOrganization(authorization: string | undefined, organizationId: string) {
    return this.db.transaction().execute(async (tx) => {
      const r = await this.requireOrgAccess(tx, authorization, organizationId);
      if ('error' in r) return r.error;
      return { organization: this.toOrganization(r.org) };
    });
  }

  async updateOrganization(
    authorization: string | undefined,
    organizationId: string,
    input: components['schemas']['UpdateOrganizationRequest'],
    requestId: string,
  ) {
    return this.db.transaction().execute(async (tx) => {
      const r = await this.requireOrgAccess(tx, authorization, organizationId, ['owner', 'admin']);
      if ('error' in r) return r.error;
      const patch: Partial<{
        legal_name: string;
        legal_name_normalized: string;
        trading_name: string | null;
        registration_number: string | null;
        updated_at: Date;
      }> = { updated_at: r.now };
      if (input.legalName !== undefined) {
        const legalNameNormalized = normalizeOrganizationName(input.legalName);
        if (
          await this.hasVisibleOrganizationNameConflict(
            tx,
            r.user.id,
            legalNameNormalized,
            organizationId,
          )
        ) {
          return 'conflict' as const;
        }
        patch.legal_name = input.legalName;
        patch.legal_name_normalized = legalNameNormalized;
      }
      if (input.tradingName !== undefined) patch.trading_name = input.tradingName;
      if (input.registrationNumber !== undefined)
        patch.registration_number = input.registrationNumber;
      const updated = await tx
        .updateTable('organizations')
        .set(patch)
        .where('id', '=', organizationId)
        .returningAll()
        .executeTakeFirstOrThrow();
      await tx
        .insertInto('identity_audit_events')
        .values({
          actor_user_id: r.user.id,
          target_user_id: r.user.id,
          action: 'organization.updated',
          result: 'success',
          request_id: requestId,
          occurred_at: r.now,
        })
        .execute();
      return { organization: this.toOrganization(updated) };
    });
  }

  async listOrganizationMembers(
    authorization: string | undefined,
    organizationId: string,
    cursor?: string,
    limit = 20,
  ) {
    return this.db.transaction().execute(async (tx) => {
      const r = await this.requireOrgAccess(tx, authorization, organizationId);
      if ('error' in r) return r.error;
      let offset = 0;
      if (cursor) {
        try {
          offset = Math.max(
            0,
            parseInt(Buffer.from(cursor, 'base64url').toString('utf8'), 10) || 0,
          );
        } catch {
          return 'bad_cursor' as const;
        }
      }
      const rows = await tx
        .selectFrom('organization_members as m')
        .innerJoin('identity_users as u', 'u.id', 'm.user_id')
        .select(['m.id', 'm.user_id', 'u.email', 'm.role', 'm.status', 'm.created_at'])
        .where('m.organization_id', '=', organizationId)
        .orderBy('m.created_at', 'asc')
        .orderBy('m.id', 'asc')
        .limit(limit + 1)
        .offset(offset)
        .execute();
      const hasMore = rows.length > limit;
      const pageRows = hasMore ? rows.slice(0, limit) : rows;
      return {
        members: pageRows.map((x) => this.toMember(x)),
        page: {
          nextCursor: hasMore
            ? Buffer.from(String(offset + limit), 'utf8').toString('base64url')
            : null,
          hasMore,
        },
      };
    });
  }

  async inviteOrganizationMember(
    authorization: string | undefined,
    organizationId: string,
    input: components['schemas']['InviteMemberRequest'],
    requestId: string,
  ) {
    return this.db.transaction().execute(async (tx) => {
      const r = await this.requireOrgAccess(tx, authorization, organizationId, ['owner', 'admin']);
      if ('error' in r) return r.error;
      const email = input.email.toLowerCase();
      const existing = await tx
        .selectFrom('organization_members as m')
        .innerJoin('identity_users as u', 'u.id', 'm.user_id')
        .select('m.id')
        .where('m.organization_id', '=', organizationId)
        .where('u.email', '=', email)
        .where('m.status', '!=', 'suspended')
        .executeTakeFirst();
      if (existing) return 'conflict' as const;
      const pending = await tx
        .selectFrom('organization_invitations')
        .select('id')
        .where('organization_id', '=', organizationId)
        .where('email', '=', email)
        .where('status', '=', 'pending')
        .where('expires_at', '>', r.now)
        .executeTakeFirst();
      if (pending) return 'conflict' as const;
      const invitation = {
        id: randomUUID(),
        organization_id: organizationId,
        email,
        role: input.role,
        status: 'pending' as const,
        expires_at: new Date(r.now.getTime() + 7 * 24 * 3600 * 1000),
        created_at: r.now,
        updated_at: r.now,
      };
      await tx.insertInto('organization_invitations').values(invitation).execute();
      await tx
        .insertInto('identity_audit_events')
        .values({
          actor_user_id: r.user.id,
          target_user_id: r.user.id,
          action: 'organization.member_invited',
          result: 'success',
          request_id: requestId,
          occurred_at: r.now,
        })
        .execute();
      return { invitation: this.toInvitation(invitation) };
    });
  }

  async updateOrganizationMember(
    authorization: string | undefined,
    organizationId: string,
    memberId: string,
    role: components['schemas']['UpdateMemberRoleRequest']['role'],
    requestId: string,
  ) {
    return this.db.transaction().execute(async (tx) => {
      const r = await this.requireOrgAccess(tx, authorization, organizationId, ['owner', 'admin']);
      if ('error' in r) return r.error;
      const member = await tx
        .selectFrom('organization_members')
        .selectAll()
        .where('id', '=', memberId)
        .where('organization_id', '=', organizationId)
        .executeTakeFirst();
      if (!member) return 'not_found' as const;
      if (member.role === 'owner') return 'conflict' as const;
      const updated = await tx
        .updateTable('organization_members')
        .set({ role, updated_at: r.now })
        .where('id', '=', memberId)
        .returningAll()
        .executeTakeFirstOrThrow();
      const emailRow = await tx
        .selectFrom('identity_users')
        .select('email')
        .where('id', '=', updated.user_id)
        .executeTakeFirstOrThrow();
      await tx
        .insertInto('identity_audit_events')
        .values({
          actor_user_id: r.user.id,
          target_user_id: updated.user_id,
          action: 'organization.member_role_updated',
          result: 'success',
          request_id: requestId,
          occurred_at: r.now,
        })
        .execute();
      return { member: this.toMember({ ...updated, email: emailRow.email }) };
    });
  }

  async removeOrganizationMember(
    authorization: string | undefined,
    organizationId: string,
    memberId: string,
    requestId: string,
  ) {
    return this.db.transaction().execute(async (tx) => {
      const r = await this.requireOrgAccess(tx, authorization, organizationId, ['owner', 'admin']);
      if ('error' in r) return r.error;
      const member = await tx
        .selectFrom('organization_members')
        .selectAll()
        .where('id', '=', memberId)
        .where('organization_id', '=', organizationId)
        .executeTakeFirst();
      if (!member) return 'not_found' as const;
      if (member.role === 'owner') return 'conflict' as const;
      await tx.deleteFrom('organization_members').where('id', '=', memberId).execute();
      await tx
        .insertInto('identity_audit_events')
        .values({
          actor_user_id: r.user.id,
          target_user_id: member.user_id,
          action: 'organization.member_removed',
          result: 'success',
          request_id: requestId,
          occurred_at: r.now,
        })
        .execute();
      return 'removed' as const;
    });
  }

  private async currentVisibility(authorization: string | undefined) {
    const accessDigest = accessTokenDigest(authorization);
    if (!accessDigest) return { error: 'unauthorized' as const };
    const locked = await this.db
      .transaction()
      .execute((tx) => this.lockAccessSession(tx, accessDigest));
    if (!locked) return { error: 'unauthorized' as const };
    if (!sessionStatuses.some((status) => status === locked.user.status))
      return { error: 'forbidden' as const };
    const orgIds = await this.db
      .selectFrom('organization_members')
      .select('organization_id')
      .where('user_id', '=', locked.user.id)
      .where('status', '=', 'active')
      .execute();
    return {
      userId: locked.user.id,
      orgIds: orgIds.map((row) => row.organization_id),
    };
  }

  private async requireSubjectAccess(
    tx: Transaction<ApiDatabase>,
    authorization: string | undefined,
    subjectType: components['schemas']['VerificationSubmissionRequest']['subjectType'],
    subjectId: string,
    roles?: readonly string[],
  ) {
    const accessDigest = accessTokenDigest(authorization);
    if (!accessDigest) return { error: 'unauthorized' as const };
    const locked = await this.lockAccessSession(tx, accessDigest);
    if (!locked) return { error: 'unauthorized' as const };
    const { user, now } = locked;
    if (!sessionStatuses.some((status) => status === user.status))
      return { error: 'forbidden' as const };
    if (subjectType === 'user') {
      if (subjectId !== user.id) return { error: 'not_found' as const };
      return { user, now };
    }

    const org = await tx
      .selectFrom('organizations')
      .select('id')
      .where('id', '=', subjectId)
      .executeTakeFirst();
    if (!org) return { error: 'not_found' as const };
    const membership = await tx
      .selectFrom('organization_members')
      .select('role')
      .where('organization_id', '=', subjectId)
      .where('user_id', '=', user.id)
      .where('status', '=', 'active')
      .executeTakeFirst();
    if (!membership) return { error: 'not_found' as const };
    if (roles && !roles.includes(membership.role)) return { error: 'forbidden' as const };
    return { user, now, org };
  }

  private toSubmission(
    row: {
      id: string;
      subject_type: components['schemas']['VerificationSubmission']['subjectType'];
      subject_id: string;
      verification_type: components['schemas']['VerificationSubmission']['verificationType'];
      status: components['schemas']['VerificationSubmission']['status'];
      reason_code: string | null;
      review_reason: string | null;
      created_at: Date;
      updated_at: Date;
    },
    documentIds: string[],
  ): components['schemas']['VerificationSubmission'] {
    return {
      id: row.id,
      subjectType: row.subject_type,
      subjectId: row.subject_id,
      verificationType: row.verification_type,
      documentIds,
      status: row.status,
      reasonCode: row.reason_code,
      reviewReason: row.review_reason,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    };
  }

  private toCreditAssessment(row: {
    id: string;
    subject_type: components['schemas']['CreditAssessment']['subjectType'];
    subject_id: string;
    purpose: components['schemas']['CreditAssessment']['purpose'];
    status: components['schemas']['CreditAssessment']['status'];
    outcome: components['schemas']['CreditAssessment']['outcome'];
    reason_codes: string[];
    created_at: Date;
    completed_at: Date | null;
  }): components['schemas']['CreditAssessment'] {
    return {
      id: row.id,
      subjectType: row.subject_type,
      subjectId: row.subject_id,
      purpose: row.purpose,
      status: row.status,
      outcome: row.outcome ?? null,
      reasonCodes: row.reason_codes ?? [],
      createdAt: row.created_at.toISOString(),
      completedAt: row.completed_at?.toISOString() ?? null,
    };
  }

  private toInvoice(row: Selectable<ApiDatabase['invoices']>): components['schemas']['Invoice'] {
    return {
      id: row.id,
      organizationId: row.organization_id,
      invoiceNumber: row.invoice_number,
      debtorName: row.debtor_name,
      debtorOrganizationId: row.debtor_organization_id,
      issueDate: row.issue_date,
      dueDate: row.due_date,
      faceValue: row.face_value,
      currency: row.currency,
      status: row.status,
      description: row.description,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    };
  }

  private toDocumentReference(row: {
    id: string;
    document_type: components['schemas']['AttachDocumentRequest']['documentType'];
    file_name: string;
    content_type: string;
    status: components['schemas']['DocumentReference']['status'];
    created_at: Date;
  }): components['schemas']['DocumentReference'] {
    return {
      id: row.id,
      documentType: row.document_type,
      fileName: row.file_name,
      contentType: row.content_type,
      status: row.status,
      createdAt: row.created_at.toISOString(),
    };
  }

  async createDocumentUploadIntent(
    authorization: string | undefined,
    input: components['schemas']['DocumentUploadIntentRequest'],
    requestId: string,
  ) {
    const accessDigest = accessTokenDigest(authorization);
    if (!accessDigest) return 'unauthorized' as const;
    return this.db.transaction().execute(async (tx) => {
      const locked = await this.lockAccessSession(tx, accessDigest);
      if (!locked) return 'unauthorized' as const;
      const { user, now } = locked;
      if (!sessionStatuses.some((status) => status === user.status)) return 'forbidden' as const;

      const documentId = randomUUID();
      const uploadToken = randomBytes(32).toString('base64url');
      const expiresAt = new Date(now.getTime() + 15 * 60 * 1000);
      const document = {
        id: documentId,
        owner_user_id: user.id,
        subject_type: 'user' as const,
        subject_id: user.id,
        file_name: input.fileName,
        content_type: input.contentType,
        size_bytes: input.sizeBytes,
        purpose: input.purpose,
        upload_token_digest: createHash('sha256').update(uploadToken).digest('hex'),
        status: 'uploaded' as const,
        upload_expires_at: expiresAt,
        created_at: now,
        updated_at: now,
      };
      await tx.insertInto('verification_documents').values(document).execute();
      await tx
        .insertInto('identity_audit_events')
        .values({
          actor_user_id: user.id,
          target_user_id: user.id,
          action: 'verification.document_upload_intent_created',
          result: 'success',
          request_id: requestId,
          occurred_at: now,
        })
        .execute();
      const intent: components['schemas']['DocumentUploadIntent'] = {
        documentId,
        uploadUrl: `${this.documentUploadBaseUrl}/${documentId}?token=${uploadToken}`,
        expiresAt: expiresAt.toISOString(),
        requiredHeaders: { 'Content-Type': input.contentType },
      };
      return { intent };
    });
  }

  async submitVerification(
    authorization: string | undefined,
    input: components['schemas']['VerificationSubmissionRequest'],
    requestId: string,
  ) {
    const accessDigest = accessTokenDigest(authorization);
    if (!accessDigest) return 'unauthorized' as const;
    return this.db.transaction().execute(async (tx) => {
      const access = await this.requireSubjectAccess(
        tx,
        authorization,
        input.subjectType,
        input.subjectId,
        ['owner', 'admin'],
      );
      if ('error' in access) return access.error;
      const { user, now } = access;
      const documentIds = [...new Set(input.documentIds)];
      const documents = await tx
        .selectFrom('verification_documents')
        .select(['id', 'status'])
        .where('id', 'in', documentIds)
        .where('subject_type', '=', input.subjectType)
        .where('subject_id', '=', input.subjectId)
        .execute();
      if (
        documents.length !== documentIds.length ||
        documents.some((document) => document.status !== 'available')
      )
        return 'unprocessable' as const;
      const active = await tx
        .selectFrom('verification_submissions')
        .select('id')
        .where('subject_type', '=', input.subjectType)
        .where('subject_id', '=', input.subjectId)
        .where('verification_type', '=', input.verificationType)
        .where('status', 'in', activeSubmissionStatuses)
        .executeTakeFirst();
      if (active) return 'conflict' as const;

      const submission = {
        id: randomUUID(),
        subject_type: input.subjectType,
        subject_id: input.subjectId,
        verification_type: input.verificationType,
        status: 'submitted' as const,
        reason_code: null,
        review_reason: null,
        notes: input.notes ?? null,
        created_at: now,
        updated_at: now,
      };
      try {
        await tx.insertInto('verification_submissions').values(submission).execute();
      } catch (error) {
        if (isUniqueViolation(error)) return 'conflict' as const;
        throw error;
      }
      await tx
        .insertInto('verification_submission_documents')
        .values(
          documentIds.map((documentId) => ({
            submission_id: submission.id,
            document_id: documentId,
          })),
        )
        .execute();
      await tx
        .insertInto('identity_audit_events')
        .values({
          actor_user_id: user.id,
          target_user_id: user.id,
          action: 'verification.submitted',
          result: 'success',
          request_id: requestId,
          occurred_at: now,
        })
        .execute();
      return { submission: this.toSubmission(submission, documentIds) };
    });
  }

  async listVerificationSubmissions(
    authorization: string | undefined,
    cursor?: string,
    limit = 20,
  ) {
    const visible = await this.currentVisibility(authorization);
    if ('error' in visible) return visible.error;
    const offset = decodeOffset(cursor);
    if (offset === 'bad_cursor') return 'bad_cursor' as const;
    const rows = await this.db
      .selectFrom('verification_submissions as s')
      .select([
        's.id',
        's.subject_type',
        's.subject_id',
        's.verification_type',
        's.status',
        's.reason_code',
        's.review_reason',
        's.created_at',
        's.updated_at',
      ])
      .where((eb) => {
        const own = eb.and([
          eb('s.subject_type', '=', 'user'),
          eb('s.subject_id', '=', visible.userId),
        ]);
        if (visible.orgIds.length === 0) return own;
        return eb.or([
          own,
          eb.and([
            eb('s.subject_type', '=', 'organization'),
            eb('s.subject_id', 'in', visible.orgIds),
          ]),
        ]);
      })
      .orderBy('s.created_at', 'desc')
      .orderBy('s.id', 'desc')
      .limit(limit + 1)
      .offset(offset)
      .execute();
    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    const ids = pageRows.map((row) => row.id);
    const links = ids.length
      ? await this.db
          .selectFrom('verification_submission_documents')
          .select(['submission_id', 'document_id'])
          .where('submission_id', 'in', ids)
          .orderBy('document_id', 'asc')
          .execute()
      : [];
    const bySubmission = new Map<string, string[]>();
    for (const link of links) {
      const existing = bySubmission.get(link.submission_id) ?? [];
      existing.push(link.document_id);
      bySubmission.set(link.submission_id, existing);
    }
    return {
      submissions: pageRows.map((row) => this.toSubmission(row, bySubmission.get(row.id) ?? [])),
      page: {
        nextCursor: hasMore
          ? Buffer.from(String(offset + limit), 'utf8').toString('base64url')
          : null,
        hasMore,
      },
    };
  }

  async getVerificationSubmission(authorization: string | undefined, submissionId: string) {
    const visible = await this.currentVisibility(authorization);
    if ('error' in visible) return visible.error;
    const row = await this.db
      .selectFrom('verification_submissions as s')
      .select([
        's.id',
        's.subject_type',
        's.subject_id',
        's.verification_type',
        's.status',
        's.reason_code',
        's.review_reason',
        's.created_at',
        's.updated_at',
      ])
      .where('s.id', '=', submissionId)
      .where((eb) => {
        const own = eb.and([
          eb('s.subject_type', '=', 'user'),
          eb('s.subject_id', '=', visible.userId),
        ]);
        if (visible.orgIds.length === 0) return own;
        return eb.or([
          own,
          eb.and([
            eb('s.subject_type', '=', 'organization'),
            eb('s.subject_id', 'in', visible.orgIds),
          ]),
        ]);
      })
      .executeTakeFirst();
    if (!row) return 'not_found' as const;
    const links = await this.db
      .selectFrom('verification_submission_documents')
      .select('document_id')
      .where('submission_id', '=', submissionId)
      .orderBy('document_id', 'asc')
      .execute();
    return {
      submission: this.toSubmission(
        row,
        links.map((link) => link.document_id),
      ),
    };
  }

  async createCreditAssessment(
    authorization: string | undefined,
    input: components['schemas']['CreditAssessmentRequest'],
    requestId: string,
  ) {
    const accessDigest = accessTokenDigest(authorization);
    if (!accessDigest) return 'unauthorized' as const;
    return this.db.transaction().execute(async (tx) => {
      const access = await this.requireSubjectAccess(
        tx,
        authorization,
        input.subjectType,
        input.subjectId,
        ['owner', 'admin'],
      );
      if ('error' in access) return access.error;
      const { user, now } = access;
      const active = await tx
        .selectFrom('credit_assessments')
        .select('id')
        .where('subject_type', '=', input.subjectType)
        .where('subject_id', '=', input.subjectId)
        .where('purpose', '=', input.purpose)
        .where('status', 'in', activeAssessmentStatuses)
        .executeTakeFirst();
      if (active) return 'conflict' as const;

      const assessment = {
        id: randomUUID(),
        subject_type: input.subjectType,
        subject_id: input.subjectId,
        purpose: input.purpose,
        application_id: input.applicationId ?? null,
        status: 'queued' as const,
        outcome: null,
        reason_codes: [],
        created_at: now,
        completed_at: null,
      };
      try {
        await tx.insertInto('credit_assessments').values(assessment).execute();
      } catch (error) {
        if (isUniqueViolation(error)) return 'conflict' as const;
        throw error;
      }
      await tx
        .insertInto('identity_audit_events')
        .values({
          actor_user_id: user.id,
          target_user_id: user.id,
          action: 'credit_assessment.requested',
          result: 'success',
          request_id: requestId,
          occurred_at: now,
        })
        .execute();
      return { assessment: this.toCreditAssessment(assessment) };
    });
  }

  async listCreditAssessments(authorization: string | undefined, cursor?: string, limit = 20) {
    const visible = await this.currentVisibility(authorization);
    if ('error' in visible) return visible.error;
    const offset = decodeOffset(cursor);
    if (offset === 'bad_cursor') return 'bad_cursor' as const;
    const rows = await this.db
      .selectFrom('credit_assessments as c')
      .select([
        'c.id',
        'c.subject_type',
        'c.subject_id',
        'c.purpose',
        'c.status',
        'c.outcome',
        'c.reason_codes',
        'c.created_at',
        'c.completed_at',
      ])
      .where((eb) => {
        const own = eb.and([
          eb('c.subject_type', '=', 'user'),
          eb('c.subject_id', '=', visible.userId),
        ]);
        if (visible.orgIds.length === 0) return own;
        return eb.or([
          own,
          eb.and([
            eb('c.subject_type', '=', 'organization'),
            eb('c.subject_id', 'in', visible.orgIds),
          ]),
        ]);
      })
      .orderBy('c.created_at', 'desc')
      .orderBy('c.id', 'desc')
      .limit(limit + 1)
      .offset(offset)
      .execute();
    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    return {
      assessments: pageRows.map((row) => this.toCreditAssessment(row)),
      page: {
        nextCursor: hasMore
          ? Buffer.from(String(offset + limit), 'utf8').toString('base64url')
          : null,
        hasMore,
      },
    };
  }

  async getCreditAssessment(authorization: string | undefined, assessmentId: string) {
    const visible = await this.currentVisibility(authorization);
    if ('error' in visible) return visible.error;
    const row = await this.db
      .selectFrom('credit_assessments as c')
      .select([
        'c.id',
        'c.subject_type',
        'c.subject_id',
        'c.purpose',
        'c.status',
        'c.outcome',
        'c.reason_codes',
        'c.created_at',
        'c.completed_at',
      ])
      .where('c.id', '=', assessmentId)
      .where((eb) => {
        const own = eb.and([
          eb('c.subject_type', '=', 'user'),
          eb('c.subject_id', '=', visible.userId),
        ]);
        if (visible.orgIds.length === 0) return own;
        return eb.or([
          own,
          eb.and([
            eb('c.subject_type', '=', 'organization'),
            eb('c.subject_id', 'in', visible.orgIds),
          ]),
        ]);
      })
      .executeTakeFirst();
    if (!row) return 'not_found' as const;
    return { assessment: this.toCreditAssessment(row) };
  }

  private async invoiceVisibility(authorization: string | undefined) {
    const visible = await this.currentVisibility(authorization);
    if ('error' in visible) return { error: visible.error } as const;
    if (visible.orgIds.length === 0) {
      return { userId: visible.userId, orgIds: [] as string[], investorOrgIds: [] as string[] };
    }
    const orgs = await this.db
      .selectFrom('organizations')
      .select(['id', 'type'])
      .where('id', 'in', visible.orgIds)
      .execute();
    return {
      userId: visible.userId,
      orgIds: visible.orgIds,
      investorOrgIds: orgs.filter((org) => org.type === 'investor').map((org) => org.id),
    };
  }

  private async requireInvoiceMutation(
    tx: Transaction<ApiDatabase>,
    authorization: string | undefined,
    invoiceId: string,
  ) {
    const owner = await tx
      .selectFrom('invoices as i')
      .select('i.organization_id')
      .where('i.id', '=', invoiceId)
      .executeTakeFirst();
    if (!owner) return { error: 'not_found' as const };
    const access = await this.requireOrgAccess(tx, authorization, owner.organization_id, [
      ...invoiceMutationRoles,
    ]);
    if ('error' in access) return { error: access.error } as const;
    if (access.org.type !== 'vendor') return { error: 'forbidden' as const };
    // Re-read the status under a row lock shared by all draft-only mutations.
    const invoice = await tx
      .selectFrom('invoices as i')
      .select(invoiceColumns)
      .where('i.id', '=', invoiceId)
      .forUpdate('i')
      .executeTakeFirst();
    if (!invoice) return { error: 'not_found' as const };
    return {
      user: access.user,
      now: access.now,
      org: access.org,
      membership: access.membership,
      invoice,
    };
  }

  async listPurchaseOrders(
    userId: string,
    options: {
      status?: components['schemas']['PurchaseOrder']['status'];
      cursor?: string;
      limit: number;
    },
  ) {
    const { status, cursor, limit } = options;
    return this.db
      .transaction()
      .setIsolationLevel('repeatable read')
      .execute(async (tx) => {
        const scope = { namespace: purchaseOrderCursorKey, userId, status };
        const key = await tx
          .selectFrom('foundation_metadata')
          .select('value')
          .where('key', '=', purchaseOrderCursorKey)
          .executeTakeFirstOrThrow();
        const position =
          cursor === undefined ? undefined : decodeListCursor(key.value, scope, cursor);
        if (cursor !== undefined && !position) return 'bad_cursor' as const;

        const eligibleOrganizations = tx
          .selectFrom('organization_members as membership')
          .innerJoin('organizations as org', 'org.id', 'membership.organization_id')
          .select('org.id')
          .where('membership.user_id', '=', userId)
          .where('membership.status', '=', 'active')
          .where('membership.role', 'in', purchaseOrderReadRoles)
          .where('org.status', '=', 'active')
          .where('org.type', '=', 'vendor');
        if (!(await eligibleOrganizations.limit(1).executeTakeFirst())) return 'forbidden' as const;

        let query = tx
          .selectFrom('purchase_orders as purchase_order')
          .select(purchaseOrderColumns)
          .where('purchase_order.organization_id', 'in', eligibleOrganizations);
        if (status !== undefined) query = query.where('purchase_order.status', '=', status);
        if (position) {
          query = query.where(sql<boolean>`
          (purchase_order.created_at, purchase_order.id) < (${position.createdAt}::timestamptz, ${position.id}::uuid)
        `);
        }
        const rows = await query
          .orderBy('purchase_order.created_at', 'desc')
          .orderBy('purchase_order.id', 'desc')
          .limit(limit + 1)
          .execute();
        const hasMore = rows.length > limit;
        const pageRows = rows.slice(0, limit);
        const last = pageRows.at(-1);
        return {
          purchaseOrders: pageRows.map(toPurchaseOrder),
          page: {
            hasMore,
            nextCursor:
              hasMore && last
                ? encodeListCursor(key.value, scope, {
                    createdAt: last.created_at,
                    id: last.id,
                  })
                : null,
          },
        } satisfies components['schemas']['PurchaseOrderListResponse']['data'];
      });
  }

  private purchaseOrderForMember(
    connection: Kysely<ApiDatabase>,
    userId: string,
    purchaseOrderId: string,
  ) {
    return connection
      .selectFrom('purchase_orders as purchase_order')
      .innerJoin('organizations as org', 'org.id', 'purchase_order.organization_id')
      .innerJoin('organization_members as membership', 'membership.organization_id', 'org.id')
      .select(purchaseOrderColumns)
      .select([
        'org.type as organization_type',
        'org.status as organization_status',
        'membership.role',
      ])
      .where('purchase_order.id', '=', purchaseOrderId)
      .where('membership.user_id', '=', userId)
      .where('membership.status', '=', 'active');
  }

  async getPurchaseOrder(userId: string, purchaseOrderId: string) {
    const order = await this.purchaseOrderForMember(
      this.db,
      userId,
      purchaseOrderId,
    ).executeTakeFirst();
    if (!order) return 'not_found' as const;
    if (
      order.organization_type !== 'vendor' ||
      order.organization_status !== 'active' ||
      !purchaseOrderReadRoles.includes(order.role)
    ) {
      return 'forbidden' as const;
    }
    return toPurchaseOrder(order);
  }

  private async lockDraftPurchaseOrder(
    tx: Transaction<ApiDatabase>,
    accessDigest: string,
    purchaseOrderId: string,
  ) {
    const session = await this.lockAccessSession(tx, accessDigest);
    if (!session) return 'unauthorized' as const;
    const { user } = session;
    if (!sessionStatuses.some((status) => status === user.status)) return 'forbidden' as const;

    const order = await this.purchaseOrderForMember(tx, user.id, purchaseOrderId)
      .forUpdate('purchase_order')
      .forShare(['org', 'membership'])
      .executeTakeFirst();
    if (!order) return 'not_found' as const;
    if (
      order.organization_type !== 'vendor' ||
      order.organization_status !== 'active' ||
      !purchaseOrderWriteRoles.some((role) => role === order.role)
    ) {
      return 'forbidden' as const;
    }
    if (order.status !== 'draft') return 'conflict' as const;
    return { order, ...session };
  }

  async updatePurchaseOrder(
    authorization: string,
    purchaseOrderId: string,
    input: components['schemas']['UpdatePurchaseOrderRequest'],
    requestId: string,
  ) {
    const accessDigest = accessTokenDigest(authorization);
    if (!accessDigest) return 'unauthorized' as const;
    return this.db.transaction().execute(async (tx) => {
      const access = await this.lockDraftPurchaseOrder(tx, accessDigest, purchaseOrderId);
      if (typeof access === 'string') return access;
      const { order, user, now } = access;
      if (
        input.expectedDeliveryDate !== undefined &&
        input.expectedDeliveryDate < order.issue_date
      ) {
        return 'unprocessable' as const;
      }

      const updated = await tx
        .updateTable('purchase_orders as purchase_order')
        .set({
          supplier_name: input.supplierName,
          buyer_name: input.buyerName,
          expected_delivery_date: input.expectedDeliveryDate,
          description: input.description,
        })
        .where('id', '=', order.id)
        .returning(purchaseOrderColumns)
        .executeTakeFirstOrThrow();

      await tx
        .insertInto('identity_audit_events')
        .values({
          actor_user_id: user.id,
          target_user_id: user.id,
          action: 'purchase_order.updated',
          result: 'success',
          request_id: requestId,
          occurred_at: now,
        })
        .execute();

      return toPurchaseOrder(updated);
    });
  }

  async attachPurchaseOrderDocument(
    authorization: string,
    purchaseOrderId: string,
    input: components['schemas']['AttachDocumentRequest'],
    requestId: string,
  ) {
    const accessDigest = accessTokenDigest(authorization);
    if (!accessDigest) return 'unauthorized' as const;
    return this.db.transaction().execute(async (tx) => {
      const access = await this.lockDraftPurchaseOrder(tx, accessDigest, purchaseOrderId);
      if (typeof access === 'string') return access;
      const { order, user, now } = access;

      const document = await tx
        .selectFrom('verification_documents')
        .select(['id', 'file_name', 'content_type', 'status', 'created_at'])
        .where('id', '=', input.documentId)
        .where(({ and, or, eb }) =>
          or([
            and([
              eb('subject_type', '=', 'organization'),
              eb('subject_id', '=', order.organization_id),
            ]),
            and([
              eb('subject_type', '=', 'user'),
              eb('subject_id', '=', user.id),
              eb('owner_user_id', '=', user.id),
            ]),
          ]),
        )
        .forShare()
        .executeTakeFirst();
      if (!document) return 'not_found' as const;
      if (document.status !== 'available') return 'unprocessable' as const;

      const inserted = await tx
        .insertInto('purchase_order_documents')
        .values({
          purchase_order_id: order.id,
          document_id: document.id,
          document_type: input.documentType,
          attached_at: now,
        })
        .onConflict((conflict) =>
          conflict.columns(['purchase_order_id', 'document_id']).doNothing(),
        )
        .returning('document_id')
        .executeTakeFirst();
      if (!inserted) return 'conflict' as const;

      await tx
        .insertInto('identity_audit_events')
        .values({
          actor_user_id: user.id,
          target_user_id: user.id,
          action: 'purchase_order.document_attached',
          result: 'success',
          request_id: requestId,
          occurred_at: now,
        })
        .execute();

      return this.toDocumentReference({ ...document, document_type: input.documentType });
    });
  }

  async submitPurchaseOrder(authorization: string, purchaseOrderId: string, requestId: string) {
    const accessDigest = accessTokenDigest(authorization);
    if (!accessDigest) return 'unauthorized' as const;
    return this.db.transaction().execute(async (tx) => {
      const access = await this.lockDraftPurchaseOrder(tx, accessDigest, purchaseOrderId);
      if (typeof access === 'string') return access;
      const { order, user, now } = access;

      if (
        !order.purchase_order_number.trim() ||
        !order.supplier_name.trim() ||
        !order.buyer_name.trim() ||
        !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(order.issue_date) ||
        !/^(0|[1-9][0-9]*)(\.[0-9]{1,4})?$/.test(order.order_value) ||
        /^0(?:\.0+)?$/.test(order.order_value) ||
        !/^[A-Z]{3}$/.test(order.currency)
      ) {
        return 'unprocessable' as const;
      }

      const submitted = await tx
        .updateTable('purchase_orders as purchase_order')
        .set({ status: 'submitted' })
        .where('id', '=', order.id)
        .returning(purchaseOrderColumns)
        .executeTakeFirstOrThrow();

      await tx
        .insertInto('identity_audit_events')
        .values({
          actor_user_id: user.id,
          target_user_id: user.id,
          action: 'purchase_order.submitted',
          result: 'success',
          request_id: requestId,
          occurred_at: now,
        })
        .execute();

      return toPurchaseOrder(submitted);
    });
  }

  async createPurchaseOrder(
    authorization: string,
    input: components['schemas']['CreatePurchaseOrderRequest'],
    requestId: string,
  ) {
    return this.db.transaction().execute(async (tx) => {
      const access = await this.requireOrgAccess(
        tx,
        authorization,
        input.organizationId,
        [...purchaseOrderWriteRoles],
        true,
      );
      if (access.error) return access.error;
      if (access.org.type !== 'vendor' || access.org.status !== 'active') {
        return 'forbidden' as const;
      }
      if (
        /^0(?:\.0+)?$/.test(input.orderValue) ||
        (input.expectedDeliveryDate !== undefined && input.expectedDeliveryDate < input.issueDate)
      ) {
        return 'unprocessable' as const;
      }

      const id = randomUUID();
      const inserted = await tx
        .insertInto('purchase_orders')
        .values({
          id,
          organization_id: access.org.id,
          purchase_order_number: input.purchaseOrderNumber,
          purchase_order_number_normalized: input.purchaseOrderNumber
            .trim()
            .toLocaleLowerCase('und'),
          supplier_name: input.supplierName,
          buyer_name: input.buyerName,
          issue_date: input.issueDate,
          expected_delivery_date: input.expectedDeliveryDate ?? null,
          order_value: input.orderValue,
          currency: input.currency,
          status: 'draft',
          description: input.description ?? null,
          created_at: access.now,
        })
        .onConflict((conflict) => conflict.constraint('purchase_orders_org_number_key').doNothing())
        .returning('id')
        .executeTakeFirst();
      if (!inserted) return 'conflict' as const;

      await tx
        .insertInto('identity_audit_events')
        .values({
          actor_user_id: access.user.id,
          target_user_id: access.user.id,
          action: 'purchase_order.created',
          result: 'success',
          request_id: requestId,
          occurred_at: access.now,
        })
        .execute();

      return {
        ...input,
        id,
        organizationId: access.org.id,
        expectedDeliveryDate: input.expectedDeliveryDate ?? null,
        description: input.description ?? null,
        status: 'draft',
        createdAt: access.now.toISOString(),
      } satisfies components['schemas']['PurchaseOrder'];
    });
  }

  private investorReadOrganizations(connection: Kysely<ApiDatabase>, userId: string) {
    return connection
      .selectFrom('organization_members as membership')
      .innerJoin('organizations as org', 'org.id', 'membership.organization_id')
      .select('org.id')
      .where('membership.user_id', '=', userId)
      .where('membership.status', '=', 'active')
      .where('membership.role', 'in', investorReadRoles)
      .where('org.status', '=', 'active')
      .where('org.type', '=', 'investor');
  }

  private publishedInvestmentOpportunities(connection: Kysely<ApiDatabase>) {
    return connection
      .selectFrom('investment_opportunities')
      .select([
        'id',
        'title',
        'summary',
        'source_type',
        'source_resource_id',
        'target_amount',
        'committed_amount',
        'currency',
        'indicative_return_rate',
        'disclosure_version',
        'status',
        sql<string>`to_char(closes_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`.as(
          'closes_at',
        ),
      ])
      .where('status', '=', 'published')
      .where('published_at', '<=', sql<Date>`statement_timestamp()`)
      .where('closes_at', '>', sql<Date>`statement_timestamp()`);
  }

  async listInvestmentOpportunities(
    userId: string,
    options: {
      sourceType?: components['schemas']['InvestmentOpportunity']['sourceType'];
      cursor?: string;
      limit: number;
    },
  ) {
    const { sourceType, cursor, limit } = options;
    return this.db
      .transaction()
      .setIsolationLevel('repeatable read')
      .execute(async (tx) => {
        if (!(await this.investorReadOrganizations(tx, userId).limit(1).executeTakeFirst())) {
          return 'forbidden' as const;
        }

        const scope = { namespace: investmentOpportunityCursorKey, userId, status: sourceType };
        const key = await tx
          .selectFrom('foundation_metadata')
          .select('value')
          .where('key', '=', investmentOpportunityCursorKey)
          .executeTakeFirstOrThrow();
        const position =
          cursor === undefined ? undefined : decodeListCursor(key.value, scope, cursor);
        if (cursor !== undefined && !position) return 'bad_cursor' as const;

        let query = this.publishedInvestmentOpportunities(tx);
        if (sourceType !== undefined) query = query.where('source_type', '=', sourceType);
        if (position) {
          query = query.where(sql<boolean>`
            (closes_at, id) > (${position.createdAt}::timestamptz, ${position.id}::uuid)
          `);
        }
        const rows = await query
          .orderBy('closes_at')
          .orderBy('id')
          .limit(limit + 1)
          .execute();
        const page = rows.slice(0, limit);
        const last = page.at(-1);
        const hasMore = rows.length > limit;

        return {
          opportunities: page.map(toInvestmentOpportunity),
          page: {
            hasMore,
            nextCursor:
              hasMore && last
                ? encodeListCursor(key.value, scope, { createdAt: last.closes_at, id: last.id })
                : null,
          },
        } satisfies components['schemas']['InvestmentOpportunityListResponse']['data'];
      });
  }

  async getInvestmentOpportunity(userId: string, opportunityId: string) {
    return this.db
      .transaction()
      .setIsolationLevel('repeatable read')
      .execute(async (tx) => {
        if (!(await this.investorReadOrganizations(tx, userId).limit(1).executeTakeFirst())) {
          return 'forbidden' as const;
        }

        const opportunity = await this.publishedInvestmentOpportunities(tx)
          .where('id', '=', opportunityId)
          .executeTakeFirst();
        return opportunity ? toInvestmentOpportunity(opportunity) : ('not_found' as const);
      });
  }

  async createInvestmentCommitment(
    authorization: string | undefined,
    opportunityId: string,
    input: components['schemas']['CreateInvestmentCommitmentRequest'],
    key: string,
    requestId: string,
  ) {
    const { investorOrganizationId, amount, currency, acknowledgedDisclosureVersion } = input;
    const keyDigest = createHash('sha256').update(key).digest('hex');
    const payloadDigest = createHash('sha256')
      .update(
        JSON.stringify([
          opportunityId.toLowerCase(),
          investorOrganizationId.toLowerCase(),
          amount,
          currency,
          acknowledgedDisclosureVersion,
        ]),
      )
      .digest('hex');

    return this.db.transaction().execute(async (tx) => {
      // The user lock in requireOrgAccess serializes retries across sessions of the principal.
      const access = await this.requireOrgAccess(
        tx,
        authorization,
        investorOrganizationId,
        ['owner', 'admin', 'finance'],
        true,
      );
      if (access.error) return access.error;
      if (access.org.type !== 'investor' || access.org.status !== 'active')
        return 'forbidden' as const;

      const prior = await tx
        .selectFrom('investment_commitment_idempotency')
        .select(['payload_digest', 'response'])
        .where('user_id', '=', access.user.id)
        .where('key_digest', '=', keyDigest)
        .executeTakeFirst();
      if (prior)
        return prior.payload_digest === payloadDigest ? prior.response : ('conflict' as const);

      // Lock before checking publication so a request that waits for another writer uses a fresh cutoff.
      const locked = await tx
        .selectFrom('investment_opportunities')
        .select('id')
        .where('id', '=', opportunityId)
        .forNoKeyUpdate()
        .executeTakeFirst();
      if (!locked) return 'not_found' as const;
      const opportunity = await this.publishedInvestmentOpportunities(tx)
        .select([
          sql<string>`greatest(target_amount - committed_amount, 0)::text`.as('remaining'),
          sql<Date>`statement_timestamp()`.as('received_at'),
        ])
        .where('id', '=', locked.id)
        .executeTakeFirst();
      if (!opportunity) return 'not_found' as const;
      if (!/[1-9]/.test(amount) || currency !== opportunity.currency)
        return 'unprocessable' as const;
      if (
        acknowledgedDisclosureVersion !== opportunity.disclosure_version ||
        compareFinancingAmounts(amount, opportunity.remaining) > 0
      )
        return 'conflict' as const;

      const commitment = {
        id: randomUUID(),
        opportunityId: opportunity.id,
        investorOrganizationId: access.org.id,
        amount,
        currency,
        status: 'initiated',
        transactionId: null,
        createdAt: opportunity.received_at.toISOString(),
      } satisfies components['schemas']['InvestmentCommitment'];
      const inserted = await tx
        .insertInto('investment_commitments')
        .values({
          id: commitment.id,
          opportunity_id: commitment.opportunityId,
          investor_organization_id: commitment.investorOrganizationId,
          amount,
          currency,
          status: commitment.status,
          acknowledged_disclosure_version: acknowledgedDisclosureVersion,
          actor_user_id: access.user.id,
          request_id: requestId,
          created_at: opportunity.received_at,
        })
        .onConflict((conflict) =>
          conflict.columns(['opportunity_id', 'investor_organization_id']).doNothing(),
        )
        .returning('id')
        .executeTakeFirst();
      if (!inserted) return 'conflict' as const;

      await tx
        .updateTable('investment_opportunities')
        .set({
          committed_amount: sql<string>`committed_amount + ${amount}::numeric`,
          status: sql<components['schemas']['InvestmentOpportunity']['status']>`
            CASE WHEN committed_amount + ${amount}::numeric = target_amount
              THEN 'fully_committed' ELSE status END
          `,
        })
        .where('id', '=', opportunity.id)
        .execute();
      await tx
        .insertInto('investment_commitment_idempotency')
        .values({
          user_id: access.user.id,
          key_digest: keyDigest,
          payload_digest: payloadDigest,
          commitment_id: commitment.id,
          response: JSON.stringify(commitment),
        })
        .execute();
      await this.recordIdentityEvent(
        tx,
        access.user.id,
        requestId,
        opportunity.received_at,
        'investment.commitment_created',
        'success',
      );
      return commitment;
    });
  }

  async listInvestmentCommitments(
    userId: string,
    { cursor, limit }: { cursor?: string; limit: number },
  ) {
    return this.db
      .transaction()
      .setIsolationLevel('repeatable read')
      .execute(async (tx) => {
        const eligibleOrganizations = this.investorReadOrganizations(tx, userId);
        if (!(await eligibleOrganizations.limit(1).executeTakeFirst())) return 'forbidden' as const;

        const scope = { namespace: investmentCommitmentCursorKey, userId };
        const key = await tx
          .selectFrom('foundation_metadata')
          .select('value')
          .where('key', '=', investmentCommitmentCursorKey)
          .executeTakeFirstOrThrow();
        const position =
          cursor === undefined ? undefined : decodeListCursor(key.value, scope, cursor);
        if (cursor !== undefined && !position) return 'bad_cursor' as const;

        let query = tx
          .selectFrom('investment_commitments')
          .select(investmentCommitmentColumns)
          .where('investor_organization_id', 'in', eligibleOrganizations);
        if (position) {
          query = query.where(sql<boolean>`
            (created_at, id) < (${position.createdAt}::timestamptz, ${position.id}::uuid)
          `);
        }
        const rows = await query
          .orderBy('created_at', 'desc')
          .orderBy('id', 'desc')
          .limit(limit + 1)
          .execute();
        const page = rows.slice(0, limit);
        const hasMore = rows.length > limit;
        const last = page.at(-1);
        return {
          commitments: page.map(toInvestmentCommitment),
          page: {
            hasMore,
            nextCursor:
              hasMore && last
                ? encodeListCursor(key.value, scope, {
                    createdAt: last.created_at_iso,
                    id: last.id,
                  })
                : null,
          },
        } satisfies components['schemas']['InvestmentCommitmentListResponse']['data'];
      });
  }

  async getInvestmentCommitment(userId: string, commitmentId: string) {
    const commitment = await this.db
      .selectFrom('investment_commitments')
      .innerJoin(
        'organizations as org',
        'org.id',
        'investment_commitments.investor_organization_id',
      )
      .innerJoin('organization_members as membership', 'membership.organization_id', 'org.id')
      .select(investmentCommitmentColumns)
      .select([
        'org.type as organization_type',
        'org.status as organization_status',
        'membership.role',
      ])
      .where('investment_commitments.id', '=', commitmentId)
      .where('membership.user_id', '=', userId)
      .where('membership.status', '=', 'active')
      .executeTakeFirst();
    if (!commitment) return 'not_found' as const;
    if (
      commitment.organization_type !== 'investor' ||
      commitment.organization_status !== 'active' ||
      !investorReadRoles.some((role) => role === commitment.role)
    ) {
      return 'forbidden' as const;
    }
    return toInvestmentCommitment(commitment);
  }

  async listTransactions(
    userId: string,
    {
      status,
      cursor,
      limit,
    }: {
      status?: components['schemas']['Transaction']['status'];
      cursor?: string;
      limit: number;
    },
  ) {
    return this.db
      .transaction()
      .setIsolationLevel('repeatable read')
      .setAccessMode('read only')
      .execute(async (tx) => {
        const eligibleOrganizations = tx
          .selectFrom('organization_members as membership')
          .innerJoin('organizations as org', 'org.id', 'membership.organization_id')
          .select('org.id')
          .where('membership.user_id', '=', userId)
          .where('membership.status', '=', 'active')
          .where('membership.role', 'in', ['owner', 'admin', 'finance'])
          .where('org.type', 'in', ['vendor', 'investor'])
          .where('org.status', '=', 'active');
        if (!(await eligibleOrganizations.limit(1).executeTakeFirst())) return 'forbidden' as const;

        const scope = { namespace: transactionCursorKey, userId, status };
        const key = await tx
          .selectFrom('foundation_metadata')
          .select('value')
          .where('key', '=', transactionCursorKey)
          .executeTakeFirstOrThrow();
        const position =
          cursor === undefined ? undefined : decodeListCursor(key.value, scope, cursor);
        if (cursor !== undefined && !position) return 'bad_cursor' as const;

        let query = tx
          .selectFrom('financial_transactions')
          .select([
            'id',
            'type',
            'status',
            'amount',
            'currency',
            'reference',
            sql<string>`to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`.as(
              'created_at_iso',
            ),
            sql<
              string | null
            >`to_char(completed_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`.as(
              'completed_at_iso',
            ),
          ])
          .where('organization_id', 'in', eligibleOrganizations);
        if (status !== undefined) query = query.where('status', '=', status);
        if (position) {
          query = query.where(sql<boolean>`
            (created_at, id) < (${position.createdAt}::timestamptz, ${position.id}::uuid)
          `);
        }
        const rows = await query
          .orderBy('created_at', 'desc')
          .orderBy('id', 'desc')
          .limit(limit + 1)
          .execute();
        const page = rows.slice(0, limit);
        const hasMore = rows.length > limit;
        const last = page.at(-1);
        return {
          transactions: page.map(({ created_at_iso, completed_at_iso, ...fields }) => ({
            ...fields,
            createdAt: created_at_iso,
            completedAt: completed_at_iso,
          })),
          page: {
            hasMore,
            nextCursor:
              hasMore && last
                ? encodeListCursor(key.value, scope, {
                    createdAt: last.created_at_iso,
                    id: last.id,
                  })
                : null,
          },
        } satisfies components['schemas']['TransactionListResponse']['data'];
      });
  }

  private financingReadOrganizations(connection: Kysely<ApiDatabase>, userId: string) {
    return connection
      .selectFrom('organization_members as membership')
      .innerJoin('organizations as org', 'org.id', 'membership.organization_id')
      .select('org.id')
      .where('membership.user_id', '=', userId)
      .where('membership.status', '=', 'active')
      .where('membership.role', 'in', financingApplicationReadRoles)
      .where('org.status', '=', 'active')
      .where('org.type', '=', 'vendor');
  }

  async hasFinancingReadAccess(userId: string) {
    const organization = await this.financingReadOrganizations(this.db, userId)
      .limit(1)
      .executeTakeFirst();
    return organization !== undefined;
  }

  async listFinancingApplications(
    userId: string,
    options: {
      status?: components['schemas']['FinancingApplication']['status'];
      cursor?: string;
      limit: number;
    },
  ) {
    const { status, cursor, limit } = options;
    return this.db
      .transaction()
      .setIsolationLevel('repeatable read')
      .execute(async (tx) => {
        const eligibleOrganizations = this.financingReadOrganizations(tx, userId);
        if (!(await eligibleOrganizations.limit(1).executeTakeFirst())) return 'forbidden' as const;

        const scope = { namespace: financingApplicationCursorKey, userId, status };
        const key = await tx
          .selectFrom('foundation_metadata')
          .select('value')
          .where('key', '=', financingApplicationCursorKey)
          .executeTakeFirstOrThrow();
        const position =
          cursor === undefined ? undefined : decodeListCursor(key.value, scope, cursor);
        if (cursor !== undefined && !position) return 'bad_cursor' as const;

        let query = tx
          .selectFrom('financing_applications as application')
          .select(financingApplicationColumns)
          .where('application.organization_id', 'in', eligibleOrganizations);
        if (status !== undefined) query = query.where('application.status', '=', status);
        if (position) {
          query = query.where(sql<boolean>`
            (application.created_at, application.id) < (${position.createdAt}::timestamptz, ${position.id}::uuid)
          `);
        }
        const rows = await query
          .orderBy('application.created_at', 'desc')
          .orderBy('application.id', 'desc')
          .limit(limit + 1)
          .execute();
        const hasMore = rows.length > limit;
        const pageRows = rows.slice(0, limit);
        const last = pageRows.at(-1);
        return {
          applications: pageRows.map(toFinancingApplication),
          page: {
            hasMore,
            nextCursor:
              hasMore && last
                ? encodeListCursor(key.value, scope, {
                    createdAt: last.created_at,
                    id: last.id,
                  })
                : null,
          },
        } satisfies components['schemas']['FinancingApplicationListResponse']['data'];
      });
  }

  private financingApplicationForMember(
    connection: Kysely<ApiDatabase>,
    userId: string,
    applicationId: string,
  ) {
    return connection
      .selectFrom('financing_applications as application')
      .innerJoin('organizations as org', 'org.id', 'application.organization_id')
      .innerJoin('organization_members as membership', 'membership.organization_id', 'org.id')
      .select(financingApplicationColumns)
      .select([
        'org.type as organization_type',
        'org.status as organization_status',
        'membership.role',
      ])
      .where('application.id', '=', applicationId)
      .where('membership.user_id', '=', userId)
      .where('membership.status', '=', 'active');
  }

  async getFinancingApplication(userId: string, applicationId: string) {
    const application = await this.financingApplicationForMember(
      this.db,
      userId,
      applicationId,
    ).executeTakeFirst();
    if (!application) return 'not_found' as const;
    if (
      application.organization_type !== 'vendor' ||
      application.organization_status !== 'active' ||
      !financingApplicationReadRoles.includes(application.role)
    ) {
      return 'forbidden' as const;
    }
    return toFinancingApplication(application);
  }

  private lockFinancingSource(
    tx: Transaction<ApiDatabase>,
    productType: 'invoice_discounting' | 'purchase_order_financing',
    organizationId: string,
    sourceResourceId: string,
  ) {
    if (productType === 'invoice_discounting') {
      return tx
        .selectFrom('invoices')
        .select(['status', 'currency', 'face_value as cap'])
        .where('organization_id', '=', organizationId)
        .where('id', '=', sourceResourceId)
        .forShare()
        .executeTakeFirst();
    }
    return tx
      .selectFrom('purchase_orders')
      .select(['status', 'currency', 'order_value as cap'])
      .where('organization_id', '=', organizationId)
      .where('id', '=', sourceResourceId)
      .forShare()
      .executeTakeFirst();
  }

  private async lockFinancingApplicationForWrite(
    tx: Transaction<ApiDatabase>,
    accessDigest: string,
    applicationId: string,
  ) {
    const session = await this.lockAccessSession(tx, accessDigest);
    if (!session) return 'unauthorized' as const;
    const { user } = session;
    if (!sessionStatuses.some((status) => status === user.status)) return 'forbidden' as const;

    const application = await this.financingApplicationForMember(tx, user.id, applicationId)
      .select('application.purpose')
      .forUpdate('application')
      .forShare(['org', 'membership'])
      .executeTakeFirst();
    if (!application) return 'not_found' as const;
    if (
      application.organization_type !== 'vendor' ||
      application.organization_status !== 'active' ||
      !financingApplicationWriteRoles.some((role) => role === application.role)
    ) {
      return 'forbidden' as const;
    }
    return { application, user };
  }

  async submitFinancingApplication(
    authorization: string,
    applicationId: string,
    requestId: string,
  ) {
    const accessDigest = accessTokenDigest(authorization);
    if (!accessDigest) return 'unauthorized' as const;

    return this.db.transaction().execute(async (tx) => {
      const access = await this.lockFinancingApplicationForWrite(tx, accessDigest, applicationId);
      if (typeof access === 'string') return access;
      const { application, user } = access;
      if (application.status !== 'draft') return 'conflict' as const;

      const {
        product_type: productType,
        source_resource_id: sourceId,
        requested_amount: amount,
      } = application;
      if (
        !application.purpose.trim() ||
        !sourceId ||
        (productType !== 'invoice_discounting' && productType !== 'purchase_order_financing')
      ) {
        return 'unprocessable' as const;
      }

      const source = await this.lockFinancingSource(
        tx,
        productType,
        application.organization_id,
        sourceId,
      );
      if (
        !source ||
        source.status !== 'submitted' ||
        source.currency !== application.currency ||
        !/^(0|[1-9][0-9]*)(\.[0-9]{1,4})?$/.test(amount) ||
        compareFinancingAmounts(amount, '0') <= 0 ||
        compareFinancingAmounts(amount, source.cap) > 0
      ) {
        return 'unprocessable' as const;
      }

      const now = new Date();
      const submitted = await tx
        .updateTable('financing_applications as application')
        .set({ status: 'submitted', updated_at: now })
        .where('application.id', '=', application.id)
        .returning(financingApplicationColumns)
        .executeTakeFirstOrThrow();

      await tx
        .insertInto('identity_audit_events')
        .values({
          actor_user_id: user.id,
          target_user_id: user.id,
          action: 'financing_application.submitted',
          result: 'success',
          request_id: requestId,
          occurred_at: now,
        })
        .execute();

      return toFinancingApplication(submitted);
    });
  }

  async withdrawFinancingApplication(
    authorization: string,
    applicationId: string,
    requestId: string,
  ) {
    const accessDigest = accessTokenDigest(authorization);
    if (!accessDigest) return 'unauthorized' as const;

    return this.db.transaction().execute(async (tx) => {
      const access = await this.lockFinancingApplicationForWrite(tx, accessDigest, applicationId);
      if (typeof access === 'string') return access;
      const { application, user } = access;

      if (application.status === 'withdrawn') return toFinancingApplication(application);
      if (
        !withdrawableFinancingApplicationStatuses.some((status) => status === application.status)
      ) {
        return 'conflict' as const;
      }

      const now = new Date();
      const withdrawn = await tx
        .updateTable('financing_applications as application')
        .set({ status: 'withdrawn', updated_at: now })
        .where('application.id', '=', application.id)
        .returning(financingApplicationColumns)
        .executeTakeFirstOrThrow();

      await tx
        .insertInto('identity_audit_events')
        .values({
          actor_user_id: user.id,
          target_user_id: user.id,
          action: 'financing_application.withdrawn',
          result: 'success',
          request_id: requestId,
          occurred_at: now,
        })
        .execute();

      return toFinancingApplication(withdrawn);
    });
  }

  async createFinancingApplication(
    authorization: string,
    input: components['schemas']['CreateFinancingApplicationRequest'],
    requestId: string,
  ) {
    return this.db.transaction().execute(async (tx) => {
      const access = await this.requireOrgAccess(
        tx,
        authorization,
        input.organizationId,
        [...financingApplicationWriteRoles],
        true,
      );
      if (access.error) return access.error;
      if (access.org.type !== 'vendor' || access.org.status !== 'active') {
        return 'forbidden' as const;
      }

      const {
        sourceResourceId,
        productType,
        requestedAmount,
        currency,
        purpose,
        tenorDays,
        metadata,
      } = input;
      const organizationId = access.org.id;
      if (
        !sourceResourceId ||
        (productType !== 'invoice_discounting' && productType !== 'purchase_order_financing')
      ) {
        return 'unprocessable' as const;
      }
      const source = await this.lockFinancingSource(
        tx,
        productType,
        organizationId,
        sourceResourceId,
      );
      if (!source) return 'not_found' as const;
      if (
        source.status !== 'submitted' ||
        source.currency !== currency ||
        /^0(?:\.0+)?$/.test(requestedAmount) ||
        compareFinancingAmounts(requestedAmount, source.cap) > 0
      ) {
        return 'unprocessable' as const;
      }

      const id = randomUUID();
      const application = await tx
        .insertInto('financing_applications')
        .values({
          id,
          organization_id: organizationId,
          product_type: productType,
          source_resource_id: sourceResourceId,
          requested_amount: requestedAmount,
          currency,
          purpose: JSON.stringify(purpose),
          tenor_days: tenorDays ?? null,
          metadata: metadata === undefined ? null : JSON.stringify(metadata),
          status: 'draft',
          created_at: access.now,
          updated_at: access.now,
        })
        .onConflict((conflict) => conflict.doNothing())
        .returning('id')
        .executeTakeFirst();
      if (!application) return 'conflict' as const;

      await tx
        .insertInto('identity_audit_events')
        .values({
          actor_user_id: access.user.id,
          target_user_id: access.user.id,
          action: 'financing_application.created',
          result: 'success',
          request_id: requestId,
          occurred_at: access.now,
        })
        .execute();

      return {
        id,
        organizationId,
        productType,
        sourceResourceId,
        requestedAmount,
        currency,
        tenorDays: tenorDays ?? null,
        status: 'draft',
        createdAt: access.now.toISOString(),
        updatedAt: access.now.toISOString(),
      } satisfies components['schemas']['FinancingApplication'];
    });
  }

  async createInvoice(
    authorization: string | undefined,
    input: components['schemas']['CreateInvoiceRequest'],
    requestId: string,
  ) {
    const accessDigest = accessTokenDigest(authorization);
    if (!accessDigest) return 'unauthorized' as const;
    return this.db.transaction().execute(async (tx) => {
      const access = await this.requireOrgAccess(tx, authorization, input.organizationId, [
        ...invoiceMutationRoles,
      ]);
      if ('error' in access) return access.error;
      if (access.org.type !== 'vendor') return 'forbidden' as const;
      const invoiceNumberNormalized = input.invoiceNumber.trim().replace(/\s+/g, ' ');
      const duplicate = await tx
        .selectFrom('invoices')
        .select('id')
        .where('organization_id', '=', input.organizationId)
        .where('invoice_number_normalized', '=', invoiceNumberNormalized.toLocaleLowerCase('und'))
        .executeTakeFirst();
      if (duplicate) return 'conflict' as const;
      const invoice = {
        id: randomUUID(),
        organization_id: input.organizationId,
        invoice_number: input.invoiceNumber,
        invoice_number_normalized: invoiceNumberNormalized.toLocaleLowerCase('und'),
        debtor_name: input.debtorName,
        debtor_organization_id: input.debtorOrganizationId ?? null,
        issue_date: input.issueDate,
        due_date: input.dueDate,
        face_value: input.faceValue,
        currency: input.currency,
        status: 'draft' as const,
        description: input.description ?? null,
        created_at: access.now,
        updated_at: access.now,
      };
      try {
        await tx.insertInto('invoices').values(invoice).execute();
      } catch (error) {
        if (isUniqueViolation(error)) return 'conflict' as const;
        throw error;
      }
      await tx
        .insertInto('identity_audit_events')
        .values({
          actor_user_id: access.user.id,
          target_user_id: access.user.id,
          action: 'invoice.created',
          result: 'success',
          request_id: requestId,
          occurred_at: access.now,
        })
        .execute();
      return { invoice: this.toInvoice(invoice) };
    });
  }

  async listInvoices(
    authorization: string | undefined,
    cursor?: string,
    limit = 20,
    status?: components['schemas']['Invoice']['status'],
  ) {
    const visible = await this.invoiceVisibility(authorization);
    if ('error' in visible) return visible.error;
    const offset = decodeOffset(cursor);
    if (offset === 'bad_cursor') return 'bad_cursor' as const;
    let query = this.db
      .selectFrom('invoices as i')
      .select(invoiceColumns)
      .where((eb) => {
        const owned =
          visible.orgIds.length > 0
            ? eb('i.organization_id', 'in', visible.orgIds)
            : eb('i.id', 'is', null);
        const discoverable =
          visible.investorOrgIds.length > 0
            ? eb('i.status', 'in', [...discoverableInvoiceStatuses])
            : eb('i.id', 'is', null);
        return eb.or([owned, discoverable]);
      });
    if (status !== undefined) query = query.where('i.status', '=', status);
    const rows = await query
      .orderBy('i.created_at', 'desc')
      .orderBy('i.id', 'desc')
      .limit(limit + 1)
      .offset(offset)
      .execute();
    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    return {
      invoices: pageRows.map((row) => this.toInvoice(row)),
      page: {
        nextCursor: hasMore
          ? Buffer.from(String(offset + limit), 'utf8').toString('base64url')
          : null,
        hasMore,
      },
    };
  }

  async getInvoice(authorization: string | undefined, invoiceId: string) {
    const visible = await this.invoiceVisibility(authorization);
    if ('error' in visible) return visible.error;
    const row = await this.db
      .selectFrom('invoices as i')
      .select(invoiceColumns)
      .where('i.id', '=', invoiceId)
      .where((eb) => {
        const owned =
          visible.orgIds.length > 0
            ? eb('i.organization_id', 'in', visible.orgIds)
            : eb('i.id', 'is', null);
        const discoverable =
          visible.investorOrgIds.length > 0
            ? eb('i.status', 'in', [...discoverableInvoiceStatuses])
            : eb('i.id', 'is', null);
        return eb.or([owned, discoverable]);
      })
      .executeTakeFirst();
    if (!row) return 'not_found' as const;
    return { invoice: this.toInvoice(row) };
  }

  async updateInvoice(
    authorization: string | undefined,
    invoiceId: string,
    input: components['schemas']['UpdateInvoiceRequest'],
    requestId: string,
  ) {
    const accessDigest = accessTokenDigest(authorization);
    if (!accessDigest) return 'unauthorized' as const;
    return this.db.transaction().execute(async (tx) => {
      const access = await this.requireInvoiceMutation(tx, authorization, invoiceId);
      if ('error' in access) return access.error;
      if (access.invoice.status !== 'draft') return 'conflict' as const;
      const patch: Partial<{
        debtor_name: string;
        debtor_organization_id: string | null;
        due_date: string;
        description: string | null;
        updated_at: Date;
      }> = { updated_at: access.now };
      if (input.debtorName !== undefined) patch.debtor_name = input.debtorName;
      if (input.debtorOrganizationId !== undefined)
        patch.debtor_organization_id = input.debtorOrganizationId;
      if (input.dueDate !== undefined) {
        if (input.dueDate < access.invoice.issue_date) return 'unprocessable' as const;
        patch.due_date = input.dueDate;
      }
      if (input.description !== undefined) patch.description = input.description;
      await tx.updateTable('invoices').set(patch).where('id', '=', invoiceId).execute();
      const updated = await tx
        .selectFrom('invoices as i')
        .select(invoiceColumns)
        .where('i.id', '=', invoiceId)
        .executeTakeFirstOrThrow();
      await tx
        .insertInto('identity_audit_events')
        .values({
          actor_user_id: access.user.id,
          target_user_id: access.user.id,
          action: 'invoice.updated',
          result: 'success',
          request_id: requestId,
          occurred_at: access.now,
        })
        .execute();
      return { invoice: this.toInvoice(updated) };
    });
  }

  async submitInvoice(authorization: string | undefined, invoiceId: string, requestId: string) {
    const accessDigest = accessTokenDigest(authorization);
    if (!accessDigest) return 'unauthorized' as const;
    return this.db.transaction().execute(async (tx) => {
      const access = await this.requireInvoiceMutation(tx, authorization, invoiceId);
      if ('error' in access) return access.error;
      if (access.invoice.status !== 'draft') return 'conflict' as const;
      const invoiceDocument = await tx
        .selectFrom('invoice_documents')
        .select('document_id')
        .where('invoice_id', '=', invoiceId)
        .where('document_type', '=', 'invoice')
        .executeTakeFirst();
      if (!invoiceDocument) return 'conflict' as const;
      await tx
        .updateTable('invoices')
        .set({ status: 'submitted', updated_at: access.now })
        .where('id', '=', invoiceId)
        .execute();
      const updated = await tx
        .selectFrom('invoices as i')
        .select(invoiceColumns)
        .where('i.id', '=', invoiceId)
        .executeTakeFirstOrThrow();
      await tx
        .insertInto('identity_audit_events')
        .values({
          actor_user_id: access.user.id,
          target_user_id: access.user.id,
          action: 'invoice.submitted',
          result: 'success',
          request_id: requestId,
          occurred_at: access.now,
        })
        .execute();
      return { invoice: this.toInvoice(updated) };
    });
  }

  async createInvoiceBid(
    authorization: string | undefined,
    invoiceId: string,
    input: components['schemas']['CreateBidRequest'],
    key: string,
    requestId: string,
  ) {
    const keyDigest = createHash('sha256').update(key).digest('hex');
    const payloadDigest = createHash('sha256')
      .update(JSON.stringify([invoiceId.toLowerCase(), input]))
      .digest('hex');
    return this.db.transaction().execute(async (tx) => {
      // The existing user/session lock also serializes this user's idempotency records.
      const access = await this.requireOrgAccess(
        tx,
        authorization,
        input.organizationId,
        ['owner', 'admin', 'finance'],
        true,
      );
      if ('error' in access) return access.error;
      if (access.org.type !== 'investor' || access.org.status !== 'active')
        return 'forbidden' as const;

      const prior = await tx
        .selectFrom('invoice_bid_idempotency')
        .select(['payload_digest', 'bid_id'])
        .where('user_id', '=', access.user.id)
        .where('key_digest', '=', keyDigest)
        .executeTakeFirst();
      if (prior) {
        if (prior.payload_digest !== payloadDigest) return 'conflict' as const;
        const bid = await tx
          .selectFrom('invoice_bids')
          .select(createdBidColumns)
          .where('id', '=', prior.bid_id)
          .executeTakeFirstOrThrow();
        return { bid: toBid({ ...bid, status: 'submitted' }) };
      }

      const invoice = await tx
        .selectFrom('invoices as i')
        .select(invoiceColumns)
        .where('i.id', '=', invoiceId)
        .forShare('i')
        .executeTakeFirst();
      if (!invoice) return 'not_found' as const;
      if (!discoverableInvoiceStatuses.some((status) => status === invoice.status))
        return 'conflict' as const;

      const discountFraction = input.discountRate.split('.')[1] ?? '';
      const discount = Number(input.discountRate);
      if (
        !/[1-9]/.test(input.offeredAmount) ||
        discountFraction.length > 4 ||
        discount < 0 ||
        discount > 100 ||
        input.currency !== invoice.currency ||
        (input.maturityDate !== undefined &&
          (input.maturityDate < invoice.issue_date || input.maturityDate > invoice.due_date))
      )
        return 'unprocessable' as const;

      const bid = await tx
        .insertInto('invoice_bids')
        .values({
          id: randomUUID(),
          invoice_id: invoice.id,
          investor_organization_id: access.org.id,
          offered_amount: input.offeredAmount,
          currency: input.currency,
          discount_rate: input.discountRate,
          maturity_date: input.maturityDate ?? null,
          message: input.message ?? null,
          status: 'submitted',
          created_at: access.now,
        })
        .onConflict((conflict) =>
          conflict
            .columns(['invoice_id', 'investor_organization_id'])
            .where(sql<boolean>`status = 'submitted'`)
            .doNothing(),
        )
        .returning(createdBidColumns)
        .executeTakeFirst();
      if (!bid) return 'conflict' as const;

      await tx
        .insertInto('invoice_bid_idempotency')
        .values({
          user_id: access.user.id,
          key_digest: keyDigest,
          payload_digest: payloadDigest,
          bid_id: bid.id,
        })
        .execute();
      await tx
        .insertInto('identity_audit_events')
        .values({
          actor_user_id: access.user.id,
          target_user_id: access.user.id,
          action: 'invoice.bid_created',
          result: 'success',
          request_id: requestId,
          occurred_at: access.now,
        })
        .execute();
      return { bid: toBid({ ...bid, status: 'submitted' }) };
    });
  }

  async getBid(authorization: string | undefined, bidId: string) {
    const accessDigest = accessTokenDigest(authorization);
    if (!accessDigest) return 'unauthorized' as const;
    return this.db.transaction().execute(async (tx) => {
      const session = await this.lockAccessSession(tx, accessDigest);
      if (!session) return 'unauthorized' as const;
      if (!sessionStatuses.some((status) => status === session.user.status))
        return 'forbidden' as const;

      const row = await tx
        .selectFrom('invoice_bids')
        .innerJoin('invoices', 'invoices.id', 'invoice_bids.invoice_id')
        .innerJoin(
          'organizations as investor',
          'investor.id',
          'invoice_bids.investor_organization_id',
        )
        .select([...createdBidColumns, 'invoice_bids.status'])
        .where('invoice_bids.id', '=', bidId)
        .where((eb) =>
          eb.exists(
            eb
              .selectFrom('organization_members as member')
              .select('member.organization_id')
              .where('member.user_id', '=', session.user.id)
              .where('member.status', '=', 'active')
              .where((membership) =>
                membership.or([
                  membership(
                    'member.organization_id',
                    '=',
                    membership.ref('invoices.organization_id'),
                  ),
                  membership.and([
                    membership('investor.type', '=', 'investor'),
                    membership('member.organization_id', '=', membership.ref('investor.id')),
                  ]),
                ]),
              ),
          ),
        )
        .executeTakeFirst();
      return row ? toBid(row) : ('not_found' as const);
    });
  }

  async withdrawBid(authorization: string | undefined, bidId: string, requestId: string) {
    const accessDigest = accessTokenDigest(authorization);
    if (!accessDigest) return 'unauthorized' as const;

    return this.db.transaction().execute(async (tx) => {
      const session = await this.lockAccessSession(tx, accessDigest);
      if (!session) return 'unauthorized' as const;
      if (!sessionStatuses.some((status) => status === session.user.status))
        return 'forbidden' as const;

      const owners = await tx
        .selectFrom('invoice_bids')
        .innerJoin('invoices', 'invoices.id', 'invoice_bids.invoice_id')
        .select([
          'invoice_bids.invoice_id',
          'invoice_bids.investor_organization_id',
          'invoices.organization_id',
        ])
        .where('invoice_bids.id', '=', bidId)
        .executeTakeFirst();
      if (!owners) return 'not_found' as const;

      const investorMembership = await tx
        .selectFrom('organization_members as member')
        .innerJoin('organizations as investor', 'investor.id', 'member.organization_id')
        .select(['member.role', 'investor.type', 'investor.status'])
        .where('member.user_id', '=', session.user.id)
        .where('member.organization_id', '=', owners.investor_organization_id)
        .where('member.status', '=', 'active')
        .forShare(['member', 'investor'])
        .executeTakeFirst();
      if (!investorMembership) {
        const invoiceMembership = await tx
          .selectFrom('organization_members')
          .select('id')
          .where('user_id', '=', session.user.id)
          .where('organization_id', '=', owners.organization_id)
          .where('status', '=', 'active')
          .executeTakeFirst();
        return invoiceMembership ? ('forbidden' as const) : ('not_found' as const);
      }
      if (
        investorMembership.type !== 'investor' ||
        investorMembership.status !== 'active' ||
        !['owner', 'admin', 'finance'].includes(investorMembership.role)
      )
        return 'forbidden' as const;

      // Lock invoice state before bid state so the decision and write use the committed cutoff.
      const invoice = await tx
        .selectFrom('invoices')
        .select('status')
        .where('id', '=', owners.invoice_id)
        .forShare()
        .executeTakeFirst();
      if (!invoice) return 'not_found' as const;

      const bid = await tx
        .selectFrom('invoice_bids')
        .select([...createdBidColumns, 'invoice_bids.status'])
        .where('id', '=', bidId)
        .forUpdate()
        .executeTakeFirst();
      if (!bid) return 'not_found' as const;
      if (bid.status === 'withdrawn') return toBid(bid);
      if (
        bid.status !== 'submitted' ||
        !discoverableInvoiceStatuses.some((status) => status === invoice.status)
      )
        return 'conflict' as const;

      await tx
        .updateTable('invoice_bids')
        .set({ status: 'withdrawn' })
        .where('id', '=', bidId)
        .execute();
      await tx
        .insertInto('identity_audit_events')
        .values({
          actor_user_id: session.user.id,
          target_user_id: session.user.id,
          action: 'invoice.bid_withdrawn',
          result: 'success',
          request_id: requestId,
          occurred_at: new Date(),
        })
        .execute();
      return toBid({ ...bid, status: 'withdrawn' });
    });
  }

  async listInvoiceBids(
    authorization: string | undefined,
    invoiceId: string,
    offset: number,
    limit: number,
  ) {
    const accessDigest = accessTokenDigest(authorization);
    if (!accessDigest) return 'unauthorized' as const;
    return this.db.transaction().execute(async (tx) => {
      const session = await this.lockAccessSession(tx, accessDigest);
      if (!session) return 'unauthorized' as const;
      if (!sessionStatuses.some((status) => status === session.user.status))
        return 'forbidden' as const;

      // Determine visibility and select the page within the same database snapshot.
      const rows = await tx
        .with('active_memberships', (db) =>
          db
            .selectFrom('organization_members')
            .select('organization_id')
            .where('user_id', '=', session.user.id)
            .where('status', '=', 'active'),
        )
        .with('invoice_access', (db) =>
          db
            .selectFrom('invoices')
            .select('invoices.id')
            .where('invoices.id', '=', invoiceId)
            .select((eb) =>
              eb
                .exists(
                  eb
                    .selectFrom('active_memberships as member')
                    .select('member.organization_id')
                    .whereRef('member.organization_id', '=', 'invoices.organization_id'),
                )
                .as('invoice_member'),
            ),
        )
        .with(
          (cte) => cte('visible_bids').notMaterialized(),
          (db) =>
            db
              .selectFrom('invoice_bids')
              .innerJoin('invoice_access as invoice', 'invoice.id', 'invoice_bids.invoice_id')
              .select([...createdBidColumns, 'invoice_bids.status'])
              .where((eb) =>
                eb.or([
                  eb('invoice.invoice_member', '=', true),
                  eb.exists(
                    eb
                      .selectFrom('active_memberships as member')
                      .innerJoin(
                        'organizations as investor',
                        'investor.id',
                        'member.organization_id',
                      )
                      .select('investor.id')
                      .where('investor.type', '=', 'investor')
                      .whereRef('investor.id', '=', 'invoice_bids.investor_organization_id'),
                  ),
                ]),
              ),
        )
        .selectFrom('invoice_access')
        .where((eb) =>
          eb.or([
            eb('invoice_access.invoice_member', '=', true),
            eb.exists(eb.selectFrom('visible_bids').select('id')),
          ]),
        )
        .leftJoinLateral(
          (eb) =>
            eb
              .selectFrom('visible_bids')
              .select([
                'visible_bids.id',
                'visible_bids.invoice_id',
                'visible_bids.investor_organization_id',
                'visible_bids.offered_amount',
                'visible_bids.currency',
                'visible_bids.discount_rate',
                'visible_bids.maturity_date',
                'visible_bids.status',
                'visible_bids.created_at',
              ])
              .orderBy('created_at', 'desc')
              .orderBy('id', 'desc')
              .limit(limit + 1)
              .offset(offset)
              .as('bid_page'),
          (join) => join.onTrue(),
        )
        .selectAll('bid_page')
        .orderBy('bid_page.created_at', 'desc')
        .orderBy('bid_page.id', 'desc')
        .execute();
      if (rows.length === 0) return 'not_found' as const;

      const bids = rows.filter((row): row is BidRow => row.id !== null);
      const hasMore = bids.length > limit;
      return {
        bids: bids.slice(0, limit).map(toBid),
        page: {
          nextCursor: hasMore
            ? Buffer.from(String(offset + limit), 'utf8').toString('base64url')
            : null,
          hasMore,
        },
      };
    });
  }

  async attachInvoiceDocument(
    authorization: string | undefined,
    invoiceId: string,
    input: components['schemas']['AttachDocumentRequest'],
    requestId: string,
  ) {
    const accessDigest = accessTokenDigest(authorization);
    if (!accessDigest) return 'unauthorized' as const;
    return this.db.transaction().execute(async (tx) => {
      const access = await this.requireInvoiceMutation(tx, authorization, invoiceId);
      if ('error' in access) return access.error;
      if (access.invoice.status !== 'draft') return 'conflict' as const;
      const document = await tx
        .selectFrom('verification_documents')
        .selectAll()
        .where('id', '=', input.documentId)
        .executeTakeFirst();
      if (!document) return 'not_found' as const;
      const accessible =
        document.subject_type === 'organization'
          ? document.subject_id === access.invoice.organization_id
          : document.subject_id === access.user.id && document.owner_user_id === access.user.id;
      if (!accessible) return 'not_found' as const;
      if (document.status !== 'available') return 'unprocessable' as const;
      const duplicate = await tx
        .selectFrom('invoice_documents')
        .select('document_id')
        .where('invoice_id', '=', invoiceId)
        .where('document_id', '=', input.documentId)
        .executeTakeFirst();
      if (duplicate) return 'conflict' as const;
      try {
        await tx
          .insertInto('invoice_documents')
          .values({
            invoice_id: invoiceId,
            document_id: input.documentId,
            document_type: input.documentType,
            attached_at: access.now,
          })
          .execute();
      } catch (error) {
        if (isUniqueViolation(error)) return 'conflict' as const;
        throw error;
      }
      await tx
        .insertInto('identity_audit_events')
        .values({
          actor_user_id: access.user.id,
          target_user_id: access.user.id,
          action: 'invoice.document_attached',
          result: 'success',
          request_id: requestId,
          occurred_at: access.now,
        })
        .execute();
      return {
        document: this.toDocumentReference({
          id: document.id,
          document_type: input.documentType,
          file_name: document.file_name,
          content_type: document.content_type,
          status: document.status,
          created_at: document.created_at,
        }),
      };
    });
  }

  async listInvoiceDocuments(
    authorization: string | undefined,
    invoiceId: string,
    cursor?: string,
    limit = 20,
  ) {
    const accessDigest = accessTokenDigest(authorization);
    if (!accessDigest) return 'unauthorized' as const;
    return this.db.transaction().execute(async (tx) => {
      const invoice = await tx
        .selectFrom('invoices')
        .select(['id', 'organization_id'])
        .where('id', '=', invoiceId)
        .executeTakeFirst();
      if (!invoice) return 'not_found' as const;
      const access = await this.requireOrgAccess(tx, authorization, invoice.organization_id);
      if ('error' in access) return access.error;
      const offset = decodeOffset(cursor);
      if (offset === 'bad_cursor') return 'bad_cursor' as const;
      const rows = await tx
        .selectFrom('invoice_documents as d')
        .innerJoin('verification_documents as v', 'v.id', 'd.document_id')
        .select([
          'v.id',
          'd.document_type',
          'v.file_name',
          'v.content_type',
          'v.status',
          'v.created_at',
        ])
        .where('d.invoice_id', '=', invoiceId)
        .orderBy('v.created_at', 'desc')
        .orderBy('v.id', 'desc')
        .limit(limit + 1)
        .offset(offset)
        .execute();
      const hasMore = rows.length > limit;
      const pageRows = hasMore ? rows.slice(0, limit) : rows;
      return {
        documents: pageRows.map((row) => this.toDocumentReference(row)),
        page: {
          nextCursor: hasMore
            ? Buffer.from(String(offset + limit), 'utf8').toString('base64url')
            : null,
          hasMore,
        },
      };
    });
  }

  async onApplicationShutdown(): Promise<void> {
    await this.db.destroy();
  }
}
