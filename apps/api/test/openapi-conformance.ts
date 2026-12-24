import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { INestApplication } from '@nestjs/common';
import Ajv2020, { type AnySchema } from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import type { Response } from 'supertest';

interface ResponseDefinition {
  $ref?: string;
  content?: Record<string, { schema?: AnySchema }>;
}

interface Operation {
  operationId: string;
  responses: Record<string, ResponseDefinition>;
}

const methods = new Set(['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace']);
const directory = '../../contracts';
const readJson = (path: string) => JSON.parse(readFileSync(`${directory}/${path}`, 'utf8'));
const bundle = readJson('generated/openapi.json') as {
  servers: { url: string }[];
  paths: Record<string, Record<string, Operation>>;
  components: { responses: Record<string, ResponseDefinition> };
};
const coverage = readJson('governance/runtime-coverage.json') as Record<string, number[]>;
const basePath = bundle.servers[0]?.url;
assert.ok(basePath);
const operations = new Map(
  Object.entries(bundle.paths).flatMap(([path, item]) =>
    Object.entries(item)
      .filter(([method]) => methods.has(method))
      .map(
        ([method, operation]) =>
          [
            operation.operationId,
            { method, path: basePath + path, responses: operation.responses },
          ] as const,
      ),
  ),
);
const verified = new Map<string, Set<number>>();
const validator = new Ajv2020({ strict: false });
addFormats(validator);

function implemented(operationId: string) {
  const operation = operations.get(operationId);
  assert.ok(operation, `Operation ${operationId} is absent from OpenAPI`);
  return operation;
}

export function expectContractResponse(operationId: string, response: Response) {
  const operation = implemented(operationId);
  expect(response.request.method).toBe(operation.method.toUpperCase());
  const route = operation.path
    .split('/')
    .map((part) =>
      /^\{[^}]+\}$/.test(part) ? '[^/]+' : part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
    )
    .join('/');
  expect(new URL(response.request.url).pathname).toMatch(new RegExp(`^${route}$`));
  let definition = operation.responses[String(response.status)];
  assert.ok(definition, `${operationId} returned undocumented status ${response.status}`);

  if (definition.$ref) {
    const prefix = '#/components/responses/';
    assert.ok(definition.$ref.startsWith(prefix), 'Expected a bundled response reference');
    definition = bundle.components.responses[definition.$ref.slice(prefix.length)];
    assert.ok(definition, `Unable to resolve the response for ${operationId}`);
  }
  if (!definition.content) {
    expect(response.text || '').toBe('');
  } else {
    const media = definition.content[response.type];
    assert.ok(
      media?.schema !== undefined,
      `${operationId} returned undocumented content type ${response.type}`,
    );
    const validate = validator.compile({ allOf: [media.schema], components: bundle.components });
    expect({ valid: validate(response.body), errors: validate.errors }).toEqual({
      valid: true,
      errors: null,
    });
  }

  const statuses = verified.get(operationId) ?? new Set<number>();
  statuses.add(response.status);
  verified.set(operationId, statuses);
}

export function expectRegisteredContractRoutes(app: INestApplication) {
  const router = app.getHttpAdapter().getInstance().router;
  const actual = router.stack.flatMap(
    (layer: { route?: { path: string; methods: Record<string, boolean> } }) =>
      layer.route
        ? Object.keys(layer.route.methods).map(
            (method) => `${method} ${layer.route?.path.replace(/:([\w]+)/g, '{$1}')}`,
          )
        : [],
  );
  const expected = Object.keys(coverage).map((operationId) => {
    const operation = implemented(operationId);
    return `${operation.method} ${operation.path}`;
  });
  expect(actual.sort()).toEqual(expected.sort());
}

export function expectRuntimeCoverage() {
  expect(Array.from(verified.keys()).sort()).toEqual(Object.keys(coverage).sort());
  for (const [operationId, statuses] of Object.entries(coverage)) {
    expect({ operationId, actual: Array.from(verified.get(operationId) ?? []).sort() }).toEqual({
      operationId,
      actual: [...statuses].sort(),
    });
    expect(statuses.some((status) => status >= 200 && status < 300)).toBe(true);
  }
}
