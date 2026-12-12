import { Inject, Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';
import type { components } from '@v-inveztor/contracts';
import { type ColumnType, Kysely, PostgresDialect, sql, type Transaction } from 'kysely';
import { Pool } from 'pg';
import { API_ENV, type Environment } from '../config/environment';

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
  identity_sessions: SessionWrite;
  identity_audit_events: {
    actor_user_id: string;
    target_user_id: string;
    action: string;
    result: string;
    request_id: string;
    occurred_at: Date;
  };
}

const loginStatuses = ['active', 'pending_verification'] as const;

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
      .where('status', 'in', loginStatuses)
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
        .where('status', 'in', loginStatuses)
        .forUpdate()
        .executeTakeFirst();
      if (!user) return undefined;

      await this.insertSession(transaction, session, 'account.logged_in', requestId);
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
    });
  }

  private async insertSession(
    transaction: Transaction<ApiDatabase>,
    session: SessionWrite,
    action: 'account.registered' | 'account.logged_in',
    requestId: string,
  ): Promise<void> {
    await transaction.insertInto('identity_sessions').values(session).execute();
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

  async onApplicationShutdown(): Promise<void> {
    await this.db.destroy();
  }
}
