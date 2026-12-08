import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';

export function databaseUrl({ test = false } = {}) {
  const file = new URL(test ? '../../apps/api/.env.test' : '../../apps/api/.env', import.meta.url);
  if (existsSync(file)) loadEnvFile(fileURLToPath(file));
  const name = test ? 'TEST_DATABASE_URL' : 'DATABASE_URL';
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name} or configure ${fileURLToPath(file)}`);

  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} must be a PostgreSQL connection URL`);
  }
  if (
    !['postgresql:', 'postgres:'].includes(url.protocol) ||
    !url.hostname ||
    url.pathname.length < 2
  ) {
    throw new Error(`${name} must specify a PostgreSQL host and database`);
  }
  if (test && !url.pathname.endsWith('_test')) {
    throw new Error('Test migrations require a database name ending in _test');
  }
  return value;
}
