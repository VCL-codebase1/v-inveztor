import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';

test('the original approved specification is preserved byte for byte', () => {
  const expected = '3c995ce856af0975902e924b332a10cf03980980b0f52ce10641b539b28e3148';
  const path = new URL('../contracts/openapi/baselines/v1.0.0.yaml', import.meta.url);
  assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'), expected);
});

test('the active specification uses OpenAPI 3.1 and retains the two foundation operations', () => {
  const path = new URL('../contracts/openapi/openapi.yaml', import.meta.url);
  const spec = parse(readFileSync(path, 'utf8'));
  assert.equal(spec.openapi, '3.1.1');
  assert.equal(spec.paths['/health'].get.operationId, 'getHealth');
  assert.equal(spec.paths['/health/ready'].get.operationId, 'getReadiness');
});
