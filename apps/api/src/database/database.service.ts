import { Inject, Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';
import { Kysely, PostgresDialect, sql } from 'kysely';
import { Pool } from 'pg';
import { API_ENV, type Environment } from '../config/environment';

interface FoundationDatabase {
  foundation_metadata: { key: string; value: string };
}

@Injectable()
export class DatabaseService implements OnApplicationShutdown {
  private readonly db: Kysely<FoundationDatabase>;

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

  async onApplicationShutdown(): Promise<void> {
    await this.db.destroy();
  }
}
