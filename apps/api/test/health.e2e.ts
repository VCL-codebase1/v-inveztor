import 'reflect-metadata';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { API_ENV, parseEnvironment } from '../src/config/environment';
import { DatabaseService } from '../src/database/database.service';
import { configureHttp } from '../src/infrastructure/security/configure-http';

const bundle = JSON.parse(readFileSync(resolve('../../contracts/generated/openapi.json'), 'utf8'));
const validator = new Ajv2020({ strict: false });
addFormats(validator);

function expectSchema(name: string, body: unknown) {
  const validate = validator.compile({
    $ref: `#/components/schemas/${name}`,
    components: bundle.components,
  });
  expect({ valid: validate(body), errors: validate.errors }).toEqual({ valid: true, errors: null });
}

let app: INestApplication;
beforeAll(async () => {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || !new URL(url).pathname.endsWith('_test')) {
    throw new Error('Configure TEST_DATABASE_URL with a migrated database ending in _test');
  }
  const config = parseEnvironment({
    NODE_ENV: 'test',
    DATABASE_URL: url,
    CORS_ORIGINS: 'http://localhost:3000',
  });
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(API_ENV)
    .useValue(config)
    .compile();
  app = module.createNestApplication({ logger: false });
  configureHttp(app, config);
  await app.init();
});

afterAll(async () => {
  await app?.close();
});

test('exposes exactly the two approved foundation routes', () => {
  const router = app.getHttpAdapter().getInstance().router;
  const routes = router.stack.flatMap(
    (layer: { route?: { path: string; methods: Record<string, boolean> } }) =>
      layer.route
        ? Object.keys(layer.route.methods).map((method) => `${method} ${layer.route?.path}`)
        : [],
  );
  expect(routes.sort()).toEqual(['get /api/v1/health', 'get /api/v1/health/ready']);
});

test('serves liveness with the approved schema, correlation and security headers', async () => {
  const response = await request(app.getHttpServer())
    .get('/api/v1/health')
    .set('Origin', 'http://localhost:3000')
    .set('X-Request-Id', 'health-e2e')
    .expect(200)
    .expect('X-Request-Id', 'health-e2e')
    .expect('Access-Control-Allow-Origin', 'http://localhost:3000')
    .expect('X-Content-Type-Options', 'nosniff')
    .expect('Cache-Control', 'no-store');
  expectSchema('HealthResponse', response.body);
  expect(response.body.meta.requestId).toBe('health-e2e');
});

test('readiness requires a reachable, migrated PostgreSQL database', async () => {
  const response = await request(app.getHttpServer()).get('/api/v1/health/ready').expect(200);
  expectSchema('ReadinessResponse', response.body);
  expect(response.body.meta.requestId).toBe(response.headers['x-request-id']);
});

test('readiness failures return a safe 503 while liveness remains available', async () => {
  const check = jest
    .spyOn(app.get(DatabaseService), 'checkReadiness')
    .mockRejectedValueOnce(new Error('hidden db error'));
  try {
    const response = await request(app.getHttpServer())
      .get('/api/v1/health/ready')
      .expect(503)
      .expect('Retry-After', '5');
    expectSchema('ErrorResponse', response.body);
    expect(response.body.error.code).toBe('SERVICE_UNAVAILABLE');
    expect(response.text).not.toContain('hidden db error');
    await request(app.getHttpServer()).get('/api/v1/health').expect(200);
  } finally {
    check.mockRestore();
  }
});

test('rejects invalid correlation IDs and keeps CORS closed to unlisted origins', async () => {
  const response = await request(app.getHttpServer())
    .get('/api/v1/health')
    .set('Origin', 'https://unlisted.example')
    .set('X-Request-Id', 'x'.repeat(129))
    .expect(400);
  expect(response.headers['access-control-allow-origin']).toBeUndefined();
  expectSchema('ErrorResponse', response.body);
});

test('returns a safe error envelope for unknown routes', async () => {
  await request(app.getHttpServer()).get('/health').expect(404);
  const response = await request(app.getHttpServer()).get('/api/v1/unknown').expect(404);
  expectSchema('ErrorResponse', response.body);
});
