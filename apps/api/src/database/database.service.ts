import { Inject, Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';
import type { components } from '@v-inveztor/contracts';
import { Kysely, PostgresDialect, sql } from 'kysely';
import { Pool } from 'pg';
import { API_ENV, type Environment } from '../config/environment';

interface RegistrationWrite {
  user: components['schemas']['User'];
  passwordHash: string;
  sessionId: string;
  accessDigest: string;
  refreshDigest: string;
  accessExpiresAt: Date;
  refreshExpiresAt: Date;
  requestId: string;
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
    created_at: string;
    updated_at: string;
  };
  identity_sessions: {
    id: string;
    user_id: string;
    access_token_digest: string;
    refresh_token_digest: string;
    access_expires_at: Date;
    refresh_expires_at: Date;
    created_at: string;
  };
  identity_audit_events: {
    actor_user_id: string;
    target_user_id: string;
    action: string;
    result: string;
    request_id: string;
    occurred_at: string;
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

      await transaction
        .insertInto('identity_sessions')
        .values({
          id: registration.sessionId,
          user_id: inserted.id,
          access_token_digest: registration.accessDigest,
          refresh_token_digest: registration.refreshDigest,
          access_expires_at: registration.accessExpiresAt,
          refresh_expires_at: registration.refreshExpiresAt,
          created_at: user.createdAt,
        })
        .execute();
      await transaction
        .insertInto('identity_audit_events')
        .values({
          actor_user_id: inserted.id,
          target_user_id: inserted.id,
          action: 'account.registered',
          result: 'success',
          request_id: registration.requestId,
          occurred_at: user.createdAt,
        })
        .execute();
      return true;
    });
  }

  async onApplicationShutdown(): Promise<void> {
    await this.db.destroy();
  }
}
