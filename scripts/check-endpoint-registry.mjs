import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const spec = parse(read('../contracts/openapi/openapi.yaml'));
const { endpoints } = JSON.parse(read('../contracts/governance/approved-endpoints.json'));
const register = parse(read('../contracts/governance/endpoint-register.yaml'));
const matrix = parse(read('../contracts/governance/test-matrix.yaml'));
const plan = parse(read('../contracts/governance/sprint-plan.yaml'));
const coverage = JSON.parse(read('../contracts/governance/runtime-coverage.json'));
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
      operation,
      parameters: [...(item.parameters ?? []), ...(operation.parameters ?? [])],
    })),
);
const identities = (entries) =>
  entries
    .map(({ method, path, operationId, tag }) => ({ method, path, operationId, tag }))
    .sort((a, b) => a.path.localeCompare(b.path) || a.method.localeCompare(b.method));
const expected = identities(found);
assert.deepEqual(
  identities(endpoints),
  expected,
  'Approved endpoint registry differs from OpenAPI',
);
assert.deepEqual(
  identities(register.endpoints),
  expected,
  'Endpoint register differs from OpenAPI',
);
assert.deepEqual(identities(matrix.operations), expected, 'Test matrix differs from OpenAPI');
assert.equal(register.endpointCount, found.length, 'Incorrect endpoint register count');
assert.equal(matrix.operationCount, found.length, 'Incorrect test matrix count');
for (const [name, document] of Object.entries({ register, matrix, plan })) {
  assert.equal(
    document.contractVersion,
    spec.info.version,
    `Incorrect contract version in ${name}`,
  );
}

function resolve(entry) {
  if (!entry?.$ref?.startsWith('#/')) return entry;
  return entry.$ref
    .slice(2)
    .split('/')
    .reduce((node, segment) => node?.[segment.replaceAll('~1', '/').replaceAll('~0', '~')], spec);
}

function schemaName(entry) {
  const schema = resolve(entry)?.content?.['application/json']?.schema;
  return schema?.$ref?.match(/^#\/components\/schemas\/([^/]+)$/)?.[1] ?? null;
}

const byId = new Map(found.map((entry) => [entry.operationId, entry]));
const registerById = new Map(register.endpoints.map((entry) => [entry.operationId, entry]));
for (const row of matrix.operations) {
  const { operation, parameters } = byId.get(row.operationId);
  const security = operation.security ?? spec.security ?? [];
  const protectedOperation =
    security.length > 0 && !security.some((item) => !Object.keys(item).length);
  const headers = new Map(
    parameters
      .map(resolve)
      .filter((parameter) => parameter?.in === 'header')
      .map((parameter) => [parameter.name.toLowerCase(), parameter]),
  );
  const idempotencyRequired = headers.get('idempotency-key')?.required === true;
  const response = operation.responses[row.successStatus];
  assert.ok(
    Number.isInteger(row.successStatus) &&
      row.successStatus >= 200 &&
      row.successStatus < 300 &&
      response,
    `${row.operationId} success status`,
  );
  assert.equal(
    row.requestSchema,
    schemaName(operation.requestBody),
    `${row.operationId} request schema`,
  );
  assert.equal(row.responseSchema, schemaName(response), `${row.operationId} response schema`);
  assert.equal(row.protected, protectedOperation, `${row.operationId} security requirement`);
  assert.equal(
    row.idempotencyRequired,
    idempotencyRequired,
    `${row.operationId} test matrix idempotency`,
  );
  assert.equal(
    registerById.get(row.operationId).idempotencyRequired,
    idempotencyRequired,
    `${row.operationId} endpoint register idempotency`,
  );
  assert.ok(
    Array.isArray(row.requiredTests) && row.requiredTests.length,
    `${row.operationId} required tests`,
  );
}

const sprintIds = new Set(plan.sprints.map(({ id }) => id));
assert.equal(sprintIds.size, plan.sprints.length, 'Duplicate sprint IDs');
for (const row of register.endpoints) {
  assert.ok(sprintIds.has(row.sprint), `${row.operationId} references an unknown sprint`);
}
for (const sprint of plan.sprints) {
  const rows = register.endpoints.filter(({ sprint: id }) => id === sprint.id);
  assert.equal(
    new Set(rows.map(({ sequence }) => sequence)).size,
    rows.length,
    `Duplicate sequence in ${sprint.id}`,
  );
  assert.equal(sprint.endpointTarget, rows.length, `${sprint.id} endpoint count`);
  assert.deepEqual(
    sprint.operationIds,
    rows.sort((a, b) => a.sequence - b.sequence).map(({ operationId }) => operationId),
    `${sprint.id} operation order`,
  );
}

for (const [id, statuses] of Object.entries(coverage)) {
  const entry = byId.get(id);
  assert.ok(entry, `Runtime coverage includes unknown operation ${id}`);
  assert.ok(
    Array.isArray(statuses) && statuses.length && new Set(statuses).size === statuses.length,
    `${id} runtime coverage statuses must be nonempty and unique`,
  );
  for (const status of statuses) {
    assert.ok(
      Number.isInteger(status) && Object.hasOwn(entry.operation.responses, status),
      `${id} runtime coverage includes undocumented status ${status}`,
    );
  }
}
console.log(
  `Contract pack governance passed (${found.length} operations across ${sprintIds.size} sprints).`,
);
