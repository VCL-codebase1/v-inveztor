import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const directory = mkdtempSync(join(tmpdir(), 'inveztor-contract-'));
const bundle = join(directory, 'openapi.json');
const types = join(directory, 'schema.d.ts');
try {
  execFileSync(
    'pnpm',
    ['exec', 'redocly', 'bundle', 'contracts/openapi/openapi.yaml', '--output', bundle],
    { stdio: 'inherit' },
  );
  execFileSync('pnpm', ['exec', 'openapi-typescript', bundle, '-o', types], { stdio: 'inherit' });
  assert.ok(
    readFileSync(bundle).equals(readFileSync('contracts/generated/openapi.json')),
    'Regenerate the bundle with pnpm openapi:generate',
  );
  assert.ok(
    readFileSync(types).equals(readFileSync('packages/contracts/generated/schema.d.ts')),
    'Regenerate API types with pnpm openapi:generate',
  );
} finally {
  rmSync(directory, { recursive: true, force: true });
}
