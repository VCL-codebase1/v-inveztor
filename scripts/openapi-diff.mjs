import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parse } from 'yaml';

const releaseBaseline = 'contracts/openapi/baselines/v1.0.0.yaml';
const [suppliedBaseline, revision = 'contracts/openapi/openapi.yaml'] = process.argv.slice(2);

function convertOriginalNullableTypes(value) {
  if (!value || typeof value !== 'object') return;
  if (Object.hasOwn(value, 'nullable')) {
    if (value.nullable !== true || typeof value.type !== 'string') {
      throw new Error('Unsupported nullable schema in the preserved 3.0.3 baseline');
    }
    value.type = [value.type, 'null'];
    delete value.nullable;
  }
  for (const child of Object.values(value)) convertOriginalNullableTypes(child);
}

function checkCompatibility(baseline) {
  const check = spawnSync('oasdiff', ['breaking', '--fail-on', 'WARN', baseline, revision], {
    stdio: 'inherit',
  });
  if (check.error) throw check.error;
  process.exitCode = check.status ?? 1;
}

if (suppliedBaseline && suppliedBaseline !== releaseBaseline) {
  checkCompatibility(suppliedBaseline);
} else {
  // Compare like spec dialects. oasdiff treats OpenAPI 3.0 nullable and 3.1 type unions differently.
  const original = parse(readFileSync(releaseBaseline, 'utf8'));
  if (original.openapi !== '3.0.3') throw new Error('Unexpected release baseline dialect');
  original.openapi = '3.1.1';
  convertOriginalNullableTypes(original.components.schemas);
  const directory = mkdtempSync(join(tmpdir(), 'inveztor-baseline-'));
  try {
    const normalized = join(directory, 'openapi.json');
    writeFileSync(normalized, JSON.stringify(original));
    checkCompatibility(normalized);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}
