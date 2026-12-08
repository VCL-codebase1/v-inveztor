import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { API_ENV, parseEnvironment } from '../src/config/environment';
import { DatabaseService } from '../src/database/database.service';
import { configureHttp } from '../src/infrastructure/security/configure-http';

import {
  expectContractResponse,
  expectRegisteredContractRoutes,
  expectRuntimeCoverage,
} from './openapi-conformance';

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

test('exposes only implemented operations registered in OpenAPI', () => {
  expectRegisteredContractRoutes(app);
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
  expectContractResponse('getHealth', response);
  expect(response.body.meta.requestId).toBe('health-e2e');
});

test('readiness requires a reachable, migrated PostgreSQL database', async () => {
  const response = await request(app.getHttpServer()).get('/api/v1/health/ready').expect(200);
  expectContractResponse('getReadiness', response);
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
    expectContractResponse('getReadiness', response);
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
  expectContractResponse('getHealth', response);
});

test('returns a safe error envelope for unknown routes', async () => {
  await request(app.getHttpServer()).get('/health').expect(404);
  const response = await request(app.getHttpServer()).get('/api/v1/unknown').expect(404);
  expect(response.body).toMatchObject({ success: false, error: { code: 'NOT_FOUND' } });
});

test('readiness rejects an invalid request ID using its documented 400 response', async () => {
  const response = await request(app.getHttpServer())
    .get('/api/v1/health/ready')
    .set('X-Request-Id', 'x'.repeat(129))
    .expect(400);
  expectContractResponse('getReadiness', response);
});

test('exercises the recorded runtime contract coverage', () => {
  expectRuntimeCoverage();
});
