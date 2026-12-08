import { fileURLToPath } from 'node:url';
import { runner } from 'node-pg-migrate';
import { databaseUrl } from './environment.mjs';

const [direction, ...flags] = process.argv.slice(2);
if (
  !['up', 'down'].includes(direction) ||
  flags.length > 1 ||
  flags.some((flag) => flag !== '--test')
) {
  throw new Error('Usage: node database/scripts/migrate.mjs up|down [--test]');
}

try {
  await runner({
    databaseUrl: databaseUrl({ test: flags.includes('--test') }),
    dir: fileURLToPath(new URL('../migrations/', import.meta.url)),
    direction,
    count: direction === 'down' ? 1 : undefined,
    migrationsTable: 'pgmigrations',
    schema: 'public',
  });
} catch {
  console.error('Migration failed. Check the database connection and migration SQL.');
  process.exitCode = 1;
}
