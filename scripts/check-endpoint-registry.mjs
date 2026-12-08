import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const spec = parse(read('../contracts/openapi/openapi.yaml'));
const { endpoints } = JSON.parse(read('../contracts/governance/approved-endpoints.json'));
const methods = new Set(['get', 'post', 'put', 'patch', 'delete', 'options', 'head', 'trace']);
const basePath = spec.servers[0].url;
assert.equal(basePath, '/api/v1');

const found = Object.entries(spec.paths).flatMap(([path, item]) =>
  Object.entries(item)
    .filter(([method]) => methods.has(method))
    .map(([method, operation]) => ({
      method: method.toUpperCase(),
      path: basePath + path,
      operationId: operation.operationId,
      tag: operation.tags?.[0],
    })),
);
const order = (entries) =>
  entries.sort((a, b) => a.path.localeCompare(b.path) || a.method.localeCompare(b.method));
assert.deepEqual(
  order(found),
  order(
    endpoints.map(({ method, path, operationId, tag }) => ({ method, path, operationId, tag })),
  ),
  'OpenAPI operations must match the approved endpoint registry',
);
console.log(`Endpoint registry passed (${found.length} operations).`);
