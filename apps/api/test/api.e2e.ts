import 'reflect-metadata';
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { verify } from '@node-rs/argon2';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Pool } from 'pg';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { API_ENV, parseEnvironment } from '../src/config/environment';
import { DatabaseService } from '../src/database/database.service';
import { configureHttp } from '../src/infrastructure/security/configure-http';
import { loginAttemptsPerSource } from '../src/modules/authentication/login-rate.guard';
import { loginAttemptsPerIdentifier } from '../src/modules/authentication/login.service';
import { refreshAttemptsPerSource } from '../src/modules/authentication/refresh/refresh-rate.guard';
import { registrationAttemptsPerSource } from '../src/modules/authentication/registration-rate.guard';

import {
  expectContractResponse,
  expectRegisteredContractRoutes,
  expectRuntimeCoverage,
} from './openapi-conformance';

let app: INestApplication;
let database: Pool;
let testDatabaseUrl: string;
const registrationEmails: string[] = [];

function registrationInput() {
  const email = `registration-${randomUUID()}@example.test`;
  registrationEmails.push(email);
  return { email, password: randomUUID(), firstName: 'Test', lastName: 'Developer' };
}

const registerPath = '/api/v1/auth/register';
const loginPath = '/api/v1/auth/login';
const refreshPath = '/api/v1/auth/refresh';

async function startApi(url: string, mode: 'test' | 'production') {
  const config = parseEnvironment({
    NODE_ENV: mode,
    DATABASE_URL: url,
    CORS_ORIGINS: 'http://localhost:3000',
  });
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(API_ENV)
    .useValue(config)
    .compile();
  const application = module.createNestApplication({ logger: false });
  configureHttp(application, config);
  await application.init();
  return application;
}
beforeAll(async () => {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || !new URL(url).pathname.endsWith('_test')) {
    throw new Error('Configure TEST_DATABASE_URL with a migrated database ending in _test');
  }
  testDatabaseUrl = url;
  database = new Pool({ connectionString: url });
  app = await startApi(url, 'test');
});

afterAll(async () => {
  try {
    if (database) {
      const selectUsers = '(SELECT id FROM public.identity_users WHERE email = ANY($1))';
      await database.query(
        `DELETE FROM public.identity_audit_events WHERE target_user_id IN ${selectUsers}`,
        [registrationEmails],
      );
      await database.query(`DELETE FROM public.identity_sessions WHERE user_id IN ${selectUsers}`, [
        registrationEmails,
      ]);
      await database.query('DELETE FROM public.identity_users WHERE email = ANY($1)', [
        registrationEmails,
      ]);
    }
  } finally {
    await Promise.all([app?.close(), database?.end()]);
  }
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

test('registration uses the contracted response and persists only derived credentials', async () => {
  const payload = registrationInput();
  const requestId = 'registration-e2e';
  const response = await request(app.getHttpServer())
    .post(registerPath)
    .set('X-Request-Id', requestId)
    .send({ ...payload, phoneNumber: '+2348012345678' })
    .expect(201)
    .expect('X-Request-Id', requestId)
    .expect('Cache-Control', 'no-store');
  expectContractResponse('registerAccount', response);
  expect(response.body.meta.requestId).toBe(requestId);
  const { user, accessToken, refreshToken, expiresIn } = response.body.data;
  expect(user).toMatchObject({
    email: payload.email,
    phoneNumber: '+2348012345678',
    status: 'pending_verification',
    emailVerified: false,
  });
  expect(accessToken).not.toBe(refreshToken);
  expect(response.text).not.toContain(payload.password);

  const result = await database.query<{
    password_hash: string;
    access_token_digest: string;
    refresh_token_digest: string;
    access_lifetime: number;
    action: string;
    request_id: string;
  }>(
    `SELECT u.password_hash, s.access_token_digest, s.refresh_token_digest,
       EXTRACT(EPOCH FROM s.access_expires_at - s.created_at)::integer AS access_lifetime,
       a.action, a.request_id
       FROM public.identity_users u
       JOIN public.identity_sessions s ON s.user_id = u.id
       JOIN public.identity_audit_events a ON a.target_user_id = u.id AND a.actor_user_id = u.id
       WHERE u.id = $1`,
    [user.id],
  );
  expect(result.rows).toHaveLength(1);
  const [stored] = result.rows;
  assert.ok(stored);
  expect(stored.password_hash).toMatch(/^\$argon2id\$/);
  await expect(verify(stored.password_hash, payload.password)).resolves.toBe(true);
  expect(stored.access_token_digest).toBe(createHash('sha256').update(accessToken).digest('hex'));
  expect(stored.refresh_token_digest).toBe(createHash('sha256').update(refreshToken).digest('hex'));
  expect(stored.access_lifetime).toBe(expiresIn);
  expect(stored.action).toBe('account.registered');
  expect(stored.request_id).toBe(requestId);
});

test('registration rejects missing, additional and invalid values', async () => {
  const payload = registrationInput();
  for (const invalid of [
    { ...payload, firstName: undefined },
    { ...payload, role: 'administrator' },
    { ...payload, phoneNumber: null },
    { ...payload, email: 'exämple@example.test' },
    { ...payload, password: 'short' },
  ]) {
    const response = await request(app.getHttpServer())
      .post(registerPath)
      .send(invalid)
      .expect(400);
    expectContractResponse('registerAccount', response);
  }
  const result = await database.query('SELECT 1 FROM public.identity_users WHERE email = $1', [
    payload.email,
  ]);
  expect(result.rowCount).toBe(0);
});

test('concurrent registration of the same email produces one session and audit record', async () => {
  const payload = registrationInput();
  const responses = await Promise.all([
    request(app.getHttpServer()).post(registerPath).send(payload),
    request(app.getHttpServer())
      .post(registerPath)
      .send({ ...payload, email: payload.email.toUpperCase() }),
  ]);
  expect(responses.map(({ status }) => status).sort()).toEqual([201, 409]);
  for (const response of responses) expectContractResponse('registerAccount', response);

  const result = await database.query(
    `SELECT 1 FROM public.identity_users u
     JOIN public.identity_sessions s ON s.user_id = u.id
     JOIN public.identity_audit_events a ON a.target_user_id = u.id
     WHERE lower(u.email) = $1`,
    [payload.email],
  );
  expect(result.rowCount).toBe(1);
});

test('registration is disabled by default in production', async () => {
  const production = await startApi(testDatabaseUrl, 'production');
  try {
    const response = await request(production.getHttpServer())
      .post(registerPath)
      .send(registrationInput())
      .expect(403);
    expectContractResponse('registerAccount', response);
  } finally {
    await production.close();
  }
});

test('registration returns a safe contract error on persistence failure', async () => {
  const failure = jest
    .spyOn(app.get(DatabaseService), 'createRegisteredAccount')
    .mockRejectedValueOnce(new Error('private storage error'));
  try {
    const response = await request(app.getHttpServer())
      .post(registerPath)
      .send(registrationInput())
      .expect(500);
    expectContractResponse('registerAccount', response);
    expect(response.text).not.toContain('private storage error');
  } finally {
    failure.mockRestore();
  }
});

test('registration limits requests from the same connection source', async () => {
  const isolated = await startApi(testDatabaseUrl, 'test');
  try {
    for (let attempt = 0; attempt < registrationAttemptsPerSource; attempt++) {
      await request(isolated.getHttpServer())
        .post(registerPath)
        .set('X-Forwarded-For', `192.0.2.${attempt + 1}`)
        .send({})
        .expect(400);
    }
    const response = await request(isolated.getHttpServer())
      .post(registerPath)
      .send(registrationInput())
      .expect(429);
    expectContractResponse('registerAccount', response);
  } finally {
    await isolated.close();
  }
});

describe('Sprint 1 login', () => {
  async function registerLoginAccount() {
    const input = registrationInput();
    const registration = await request(app.getHttpServer())
      .post(registerPath)
      .send(input)
      .expect(201);
    return { input, session: registration.body.data };
  }

  test('signs in with a case-insensitive email and persists an audited session', async () => {
    const { input, session } = await registerLoginAccount();
    const requestId = 'login-e2e';
    const response = await request(app.getHttpServer())
      .post(loginPath)
      .set('X-Request-Id', requestId)
      .send({ identifier: input.email.toUpperCase(), password: input.password })
      .expect(200)
      .expect('X-Request-Id', requestId)
      .expect('Cache-Control', 'no-store');
    expectContractResponse('login', response);
    expect(response.body.meta.requestId).toBe(requestId);
    const loggedIn = response.body.data;
    expect(loggedIn.user).toEqual(session.user);
    expect(loggedIn.accessToken).not.toBe(session.accessToken);
    expect(loggedIn.refreshToken).not.toBe(session.refreshToken);
    expect(response.text).not.toContain(input.password);

    const digest = (value: string) => createHash('sha256').update(value).digest('hex');
    const result = await database.query(
      `SELECT s.refresh_token_digest, a.action, a.result, a.request_id
       FROM public.identity_sessions s
       JOIN public.identity_audit_events a ON a.actor_user_id = s.user_id AND a.target_user_id = s.user_id
       WHERE s.user_id = $1 AND s.access_token_digest = $2 AND a.request_id = $3`,
      [session.user.id, digest(loggedIn.accessToken), requestId],
    );
    expect(result.rows).toEqual([
      {
        refresh_token_digest: digest(loggedIn.refreshToken),
        action: 'account.logged_in',
        result: 'success',
        request_id: requestId,
      },
    ]);
    const previous = await database.query(
      'SELECT 1 FROM public.identity_sessions WHERE access_token_digest = $1',
      [digest(session.accessToken)],
    );
    expect(previous.rowCount).toBe(1);
  });

  test('uses the same 401 for wrong credentials, a missing account and disabled account states', async () => {
    const { input, session } = await registerLoginAccount();
    const check = (identifier: string, password: string) =>
      request(app.getHttpServer())
        .post(loginPath)
        .set('X-Request-Id', 'login-rejected')
        .send({ identifier, password })
        .expect(401);
    const wrong = await check(input.email, randomUUID());
    const missing = await check(registrationInput().email, input.password);
    await database.query("UPDATE public.identity_users SET status = 'suspended' WHERE id = $1", [
      session.user.id,
    ]);
    const suspended = await check(input.email, input.password);
    await database.query("UPDATE public.identity_users SET status = 'closed' WHERE id = $1", [
      session.user.id,
    ]);
    const closed = await check(input.email, input.password);
    for (const response of [wrong, missing, suspended, closed]) {
      expectContractResponse('login', response);
      expect(response.body).toEqual(wrong.body);
    }
    const result = await database.query(
      'SELECT 1 FROM public.identity_sessions WHERE user_id = $1',
      [session.user.id],
    );
    expect(result.rowCount).toBe(1);
  });

  test('checks credential and account state again before inserting a session', async () => {
    const { input, session } = await registerLoginAccount();
    const service = app.get(DatabaseService);
    const createSession = service.createLoginSession.bind(service);
    const change = jest
      .spyOn(service, 'createLoginSession')
      .mockImplementationOnce(async (...args) => {
        await database.query(
          "UPDATE public.identity_users SET status = 'suspended' WHERE id = $1",
          [session.user.id],
        );
        return createSession(...args);
      });
    try {
      const response = await request(app.getHttpServer())
        .post(loginPath)
        .send({ identifier: input.email, password: input.password })
        .expect(401);
      expectContractResponse('login', response);
      const result = await database.query(
        "SELECT 1 FROM public.identity_audit_events WHERE target_user_id = $1 AND action = 'account.logged_in'",
        [session.user.id],
      );
      expect(result.rowCount).toBe(0);
    } finally {
      change.mockRestore();
    }
  });

  test('rejects missing, additional and non-string login fields', async () => {
    for (const input of [
      { identifier: 'local@example.test' },
      { identifier: 'local@example.test', password: 42 },
      { identifier: 'local@example.test', password: randomUUID(), extra: true },
    ]) {
      const response = await request(app.getHttpServer()).post(loginPath).send(input).expect(400);
      expectContractResponse('login', response);
    }
  });

  test('keeps login disabled by default in production', async () => {
    const production = await startApi(testDatabaseUrl, 'production');
    try {
      const response = await request(production.getHttpServer())
        .post(loginPath)
        .send({ identifier: 'local@example.test', password: randomUUID() })
        .expect(403);
      expectContractResponse('login', response);
    } finally {
      await production.close();
    }
  });

  test('returns a safe contract error if credential storage is unavailable', async () => {
    const failure = jest
      .spyOn(app.get(DatabaseService), 'findLoginAccount')
      .mockRejectedValueOnce(new Error('private storage error'));
    try {
      const response = await request(app.getHttpServer())
        .post(loginPath)
        .send({ identifier: 'local@example.test', password: randomUUID() })
        .expect(500);
      expectContractResponse('login', response);
      expect(response.text).not.toContain('private storage error');
    } finally {
      failure.mockRestore();
    }
  });

  test('bounds retries for one normalized identifier and for the connection source', async () => {
    const isolated = await startApi(testDatabaseUrl, 'test');
    const identifier = registrationInput().email;
    const password = randomUUID();
    try {
      for (let attempt = 0; attempt < loginAttemptsPerIdentifier; attempt++) {
        await request(isolated.getHttpServer())
          .post(loginPath)
          .send({ identifier, password })
          .expect(401);
      }
      const locked = await request(isolated.getHttpServer())
        .post(loginPath)
        .send({ identifier: identifier.toUpperCase(), password })
        .expect(429);
      expectContractResponse('login', locked);

      for (
        let attempt = loginAttemptsPerIdentifier + 1;
        attempt < loginAttemptsPerSource;
        attempt++
      ) {
        await request(isolated.getHttpServer())
          .post(loginPath)
          .set('X-Forwarded-For', `192.0.2.${attempt + 1}`)
          .send({})
          .expect(400);
      }
      const limited = await request(isolated.getHttpServer())
        .post(loginPath)
        .send({ identifier: registrationInput().email, password })
        .expect(429);
      expectContractResponse('login', limited);
    } finally {
      await isolated.close();
    }
  });
});

describe('Sprint 1 session refresh', () => {
  let refreshApp: INestApplication;

  beforeAll(async () => {
    refreshApp = await startApi(testDatabaseUrl, 'test');
  });
  afterAll(async () => {
    await refreshApp?.close();
  });

  const digest = (value: string) => createHash('sha256').update(value).digest('hex');

  async function newSession(fromLogin = false) {
    const input = registrationInput();
    const registered = await request(refreshApp.getHttpServer())
      .post(registerPath)
      .send(input)
      .expect(201);
    if (!fromLogin) return registered.body.data;
    const loggedIn = await request(refreshApp.getHttpServer())
      .post(loginPath)
      .send({ identifier: input.email, password: input.password })
      .expect(200);
    return loggedIn.body.data;
  }

  function refresh(refreshToken: string, requestId = 'refresh-e2e') {
    return request(refreshApp.getHttpServer())
      .post(refreshPath)
      .set('X-Request-Id', requestId)
      .send({ refreshToken });
  }

  test('rotates a login session in place, preserves absolute expiry and audits the change', async () => {
    const original = await newSession(true);
    const before = await database.query(
      `SELECT id, refresh_expires_at FROM public.identity_sessions WHERE refresh_token_digest = $1`,
      [digest(original.refreshToken)],
    );
    expect(before.rowCount).toBe(1);
    const response = await refresh(original.refreshToken)
      .expect(200)
      .expect('X-Request-Id', 'refresh-e2e')
      .expect('Cache-Control', 'no-store');
    expectContractResponse('refreshSession', response);
    expect(response.body.meta.requestId).toBe('refresh-e2e');
    const rotated = response.body.data;
    expect(rotated.user).toEqual(original.user);
    expect(rotated.expiresIn).toBe(600);
    expect(rotated.refreshToken).not.toBe(original.refreshToken);
    expect(rotated.accessToken).not.toBe(original.accessToken);

    const after = await database.query(
      `SELECT s.id, s.access_token_digest, s.refresh_expires_at, h.refresh_token_digest AS consumed, a.action
       FROM public.identity_sessions s
       JOIN public.identity_refresh_token_history h ON h.session_id = s.id
       JOIN public.identity_audit_events a ON a.target_user_id = s.user_id
       WHERE s.refresh_token_digest = $1 AND a.request_id = $2`,
      [digest(rotated.refreshToken), 'refresh-e2e'],
    );
    expect(after.rows).toEqual([
      {
        ...before.rows[0],
        access_token_digest: digest(rotated.accessToken),
        consumed: digest(original.refreshToken),
        action: 'session.refreshed',
      },
    ]);
  });

  test('caps the new access expiry at the original refresh lifetime', async () => {
    const original = await newSession();
    const before = await database.query(
      `UPDATE public.identity_sessions
       SET access_expires_at = now() + interval '30 seconds',
           refresh_expires_at = now() + interval '2 minutes'
       WHERE refresh_token_digest = $1 RETURNING id, refresh_expires_at`,
      [digest(original.refreshToken)],
    );
    const response = await refresh(original.refreshToken, 'refresh-near-expiry').expect(200);
    expectContractResponse('refreshSession', response);
    expect(response.body.data.expiresIn).toBeGreaterThan(0);
    expect(response.body.data.expiresIn).toBeLessThan(120);
    const after = await database.query(
      `SELECT refresh_expires_at, access_expires_at < refresh_expires_at AS capped
       FROM public.identity_sessions WHERE id = $1`,
      [before.rows[0].id],
    );
    expect(after.rows).toEqual([
      { refresh_expires_at: before.rows[0].refresh_expires_at, capped: true },
    ]);
  });

  test('rejects concurrent replay exactly once and revokes only the affected session', async () => {
    const original = await newSession(true);
    const [first, second] = await Promise.all([
      refresh(original.refreshToken, 'refresh-race-a'),
      refresh(original.refreshToken, 'refresh-race-b'),
    ]);
    expect([first.status, second.status].sort()).toEqual([200, 401]);
    expectContractResponse('refreshSession', first);
    expectContractResponse('refreshSession', second);
    const successful = first.status === 200 ? first : second;
    const rejected = first.status === 401 ? first : second;
    const replay = await refresh(successful.body.data.refreshToken).expect(401);
    expectContractResponse('refreshSession', replay);
    const state = await database.query(
      `SELECT s.revoked_at IS NOT NULL AS revoked, a.action, a.result
       FROM public.identity_sessions s
       JOIN public.identity_audit_events a ON a.target_user_id = s.user_id
       WHERE s.refresh_token_digest = $1 AND a.request_id = $2`,
      [digest(successful.body.data.refreshToken), rejected.headers['x-request-id']],
    );
    expect(state.rows).toEqual([
      { revoked: true, action: 'session.refresh_reused', result: 'revoked' },
    ]);
    const active = await database.query(
      'SELECT 1 FROM public.identity_sessions WHERE user_id = $1 AND revoked_at IS NULL',
      [original.user.id],
    );
    expect(active.rowCount).toBe(1);
  });

  test('rejects unknown, expired and suspended sessions with the same response', async () => {
    const original = await newSession();
    const suspended = await newSession();
    await database.query(
      `UPDATE public.identity_sessions SET created_at = now() - interval '2 days',
       access_expires_at = now() - interval '1 day', refresh_expires_at = now() - interval '1 second'
       WHERE refresh_token_digest = $1`,
      [digest(original.refreshToken)],
    );
    await database.query("UPDATE public.identity_users SET status = 'suspended' WHERE id = $1", [
      suspended.user.id,
    ]);
    const responses = [];
    for (const token of [randomUUID(), original.refreshToken, suspended.refreshToken]) {
      responses.push(await refresh(token, 'refresh-unauthorized').expect(401));
    }
    for (const response of responses) {
      expectContractResponse('refreshSession', response);
      expect(response.body).toEqual(responses[0]?.body);
    }
  });

  test('rejects invalid payloads and keeps production refresh disabled by default', async () => {
    for (const body of [{}, { refreshToken: 25 }, { refreshToken: randomUUID(), extra: true }]) {
      const invalid = await request(refreshApp.getHttpServer())
        .post(refreshPath)
        .send(body)
        .expect(400);
      expectContractResponse('refreshSession', invalid);
    }
    const production = await startApi(testDatabaseUrl, 'production');
    try {
      const disabled = await request(production.getHttpServer())
        .post(refreshPath)
        .send({ refreshToken: randomUUID() })
        .expect(403);
      expectContractResponse('refreshSession', disabled);
    } finally {
      await production.close();
    }
  });

  test('returns a safe contract error on database failure', async () => {
    const fault = jest
      .spyOn(refreshApp.get(DatabaseService), 'rotateRefreshSession')
      .mockRejectedValueOnce(new Error('private database error'));
    try {
      const response = await refresh(randomUUID()).expect(500);
      expectContractResponse('refreshSession', response);
      expect(response.text).not.toContain('private database error');
    } finally {
      fault.mockRestore();
    }
  });

  test('limits refresh attempts by connection source', async () => {
    const isolated = await startApi(testDatabaseUrl, 'test');
    try {
      for (let attempt = 0; attempt < refreshAttemptsPerSource; attempt++) {
        await request(isolated.getHttpServer())
          .post(refreshPath)
          .set('X-Forwarded-For', `192.0.2.${attempt + 1}`)
          .send({})
          .expect(400);
      }
      const response = await request(isolated.getHttpServer())
        .post(refreshPath)
        .send({ refreshToken: randomUUID() })
        .expect(429);
      expectContractResponse('refreshSession', response);
    } finally {
      await isolated.close();
    }
  });
});

test('exercises the recorded runtime contract coverage', () => {
  expectRuntimeCoverage();
});
