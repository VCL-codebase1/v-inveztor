import { randomUUID } from 'node:crypto';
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

  constructor(@Inject(API_ENV) config: Environment) {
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
      | 'user.profile_updated',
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
      if (!target || target.revoked_at || target.refresh_expires_at <= now) return 'not_found';
      await tx
        .updateTable('identity_sessions')
        .set({ revoked_at: now })
        .where('id', '=', target.id)
        .execute();
      await this.recordIdentityEvent(tx, user.id, requestId, now, 'session.logged_out', 'success');
      return 'revoked';
    });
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
      const orgId = randomUUID();
      const memberId = randomUUID();
      const org = {
        id: orgId,
        legal_name: input.legalName,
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
      .executeTakeFirst();
    if (!org) return { error: 'not_found' as const };
    const membership = await tx
      .selectFrom('organization_members')
      .selectAll()
      .where('organization_id', '=', organizationId)
      .where('user_id', '=', user.id)
      .where('status', '=', 'active')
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
        trading_name: string | null;
        registration_number: string | null;
        updated_at: Date;
      }> = { updated_at: r.now };
      if (input.legalName !== undefined) patch.legal_name = input.legalName;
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

  async onApplicationShutdown(): Promise<void> {
    await this.db.destroy();
  }
}
