import { readFile } from 'node:fs/promises';
import pg from 'pg';
import { databaseUrl } from './environment.mjs';

const connectionString = databaseUrl();
const url = new URL(connectionString);
if (
  process.env.NODE_ENV === 'production' ||
  !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
  url.pathname !== '/inveztor'
) {
  throw new Error('Seeds require the local development database named inveztor');
}

const client = new pg.Client({ connectionString, connectionTimeoutMillis: 3000 });
try {
  await client.connect();
  await client.query(await readFile(new URL('../seeds/foundation.sql', import.meta.url), 'utf8'));
  console.log('Foundation seed applied.');
} catch {
  console.error('Seed failed. Check the local connection and apply migrations first.');
  process.exitCode = 1;
} finally {
  await client.end();
}
