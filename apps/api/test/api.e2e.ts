import 'reflect-metadata';
import assert from 'node:assert/strict';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { verify } from '@node-rs/argon2';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Pool } from 'pg';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { API_ENV, parseEnvironment } from '../src/config/environment';
import { DatabaseService } from '../src/database/database.service';
import { configureHttp } from '../src/infrastructure/security/configure-http';
import { accessSessionAttemptsPerSource } from '../src/modules/authentication/access-session-rate.guard';
import { loginAttemptsPerSource } from '../src/modules/authentication/login-rate.guard';
import { loginAttemptsPerIdentifier } from '../src/modules/authentication/login.service';
import { logoutAttemptsPerSource } from '../src/modules/authentication/logout/logout-rate.guard';
import { passwordResetRequestsPerSource } from '../src/modules/authentication/password-reset-request/password-reset-request-rate.guard';
import { passwordResetRequestsPerEmail } from '../src/modules/authentication/password-reset-request/password-reset-request.service';
import { refreshAttemptsPerSource } from '../src/modules/authentication/refresh/refresh-rate.guard';
import { resetPasswordAttemptsPerSource } from '../src/modules/authentication/reset-password/reset-password-rate.guard';
import { registrationAttemptsPerSource } from '../src/modules/authentication/registration-rate.guard';

import { verificationResendsPerSource } from '../src/modules/authentication/resend-verification/resend-verification-rate.guard';
import { verificationResendsPerEmail } from '../src/modules/authentication/resend-verification/resend-verification.service';
import { verifyEmailAttemptsPerSource } from '../src/modules/authentication/verify-email/verify-email-rate.guard';

import {
  expectContractResponse,
  expectRegisteredContractRoutes,
  expectRuntimeCoverage,
} from './openapi-conformance';

let app: INestApplication;
let database: Pool;
let testDatabaseUrl: string;
const registrationEmails: string[] = [];
const passwordResetRequestIds: string[] = [];
const verificationResendRequestIds: string[] = [];

function registrationInput() {
  const email = `registration-${randomUUID()}@example.test`;
  registrationEmails.push(email);
  return { email, password: randomUUID(), firstName: 'Test', lastName: 'Developer' };
}

const registerPath = '/api/v1/auth/register';
const loginPath = '/api/v1/auth/login';
const refreshPath = '/api/v1/auth/refresh';
const logoutPath = '/api/v1/auth/logout';
const forgotPasswordPath = '/api/v1/auth/forgot-password';
const resendVerificationPath = '/api/v1/auth/resend-verification';
const resetPasswordPath = '/api/v1/auth/reset-password';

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
      await database.query(
        'DELETE FROM public.identity_verification_resend_requests WHERE request_id = ANY($1)',
        [verificationResendRequestIds],
      );
      await database.query(
        'DELETE FROM public.identity_password_reset_requests WHERE request_id = ANY($1)',
        [passwordResetRequestIds],
      );
      const selectUsers = '(SELECT id FROM public.identity_users WHERE email = ANY($1))';
      const selectOrgs =
        '(SELECT organization_id FROM public.organization_members WHERE user_id IN ' +
        `${selectUsers})`;
      await database.query(
        `DELETE FROM public.purchase_order_documents WHERE purchase_order_id IN (
          SELECT id FROM public.purchase_orders WHERE organization_id IN ${selectOrgs}
        )`,
        [registrationEmails],
      );
      const submissionSubjects =
        `(subject_type = 'user' AND subject_id IN ${selectUsers}) OR ` +
        `(subject_type = 'organization' AND subject_id IN ${selectOrgs})`;
      await database.query(
        `DELETE FROM public.verification_submission_documents WHERE submission_id IN (
          SELECT id FROM public.verification_submissions WHERE ${submissionSubjects}
        )`,
        [registrationEmails],
      );
      await database.query(
        `DELETE FROM public.verification_submissions WHERE ${submissionSubjects}`,
        [registrationEmails],
      );
      await database.query(`DELETE FROM public.credit_assessments WHERE ${submissionSubjects}`, [
        registrationEmails,
      ]);
      await database.query(
        `DELETE FROM public.invoice_documents WHERE invoice_id IN (
          SELECT id FROM public.invoices WHERE organization_id IN ${selectOrgs}
        )`,
        [registrationEmails],
      );
      await database.query(`DELETE FROM public.invoices WHERE organization_id IN ${selectOrgs}`, [
        registrationEmails,
      ]);
      await database.query(
        `DELETE FROM public.verification_documents WHERE owner_user_id IN ${selectUsers}`,
        [registrationEmails],
      );
      await database.query(
        `DELETE FROM public.identity_audit_events WHERE target_user_id IN ${selectUsers}`,
        [registrationEmails],
      );
      await database.query(`DELETE FROM public.identity_sessions WHERE user_id IN ${selectUsers}`, [
        registrationEmails,
      ]);
      await database.query(
        `DELETE FROM public.organization_invitations WHERE organization_id IN (SELECT organization_id FROM public.organization_members WHERE user_id IN ${selectUsers})`,
        [registrationEmails],
      );
      await database.query(
        `DELETE FROM public.organization_members WHERE user_id IN ${selectUsers} OR organization_id IN (SELECT organization_id FROM public.organization_members WHERE user_id IN ${selectUsers})`,
        [registrationEmails],
      );
      await database.query(
        `DELETE FROM public.organizations WHERE id NOT IN (SELECT organization_id FROM public.organization_members)`,
      );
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

describe('Sprint 1 logout', () => {
  let logoutApp: INestApplication;
  const digest = (value: string) => createHash('sha256').update(value).digest('hex');

  beforeAll(async () => {
    logoutApp = await startApi(testDatabaseUrl, 'test');
  });
  afterAll(async () => {
    await logoutApp?.close();
  });

  async function newSessions() {
    const input = registrationInput();
    const registered = await request(logoutApp.getHttpServer())
      .post(registerPath)
      .send(input)
      .expect(201);
    const loggedIn = await request(logoutApp.getHttpServer())
      .post(loginPath)
      .send({ identifier: input.email, password: input.password })
      .expect(200);
    return { current: loggedIn.body.data, other: registered.body.data };
  }

  function logout(token: string, requestId = 'logout-e2e') {
    return request(logoutApp.getHttpServer())
      .post(logoutPath)
      .set('Authorization', `Bearer ${token}`)
      .set('X-Request-Id', requestId);
  }

  function refresh(refreshToken: string) {
    return request(logoutApp.getHttpServer()).post(refreshPath).send({ refreshToken });
  }

  test('returns an empty 204, revokes both credentials of the current session and audits it', async () => {
    const { current, other } = await newSessions();
    const response = await request(logoutApp.getHttpServer())
      .post(logoutPath)
      .set('Authorization', `bEaReR ${current.accessToken}`)
      .set('X-Request-Id', 'logout-success')
      .expect(204)
      .expect('X-Request-Id', 'logout-success')
      .expect('Cache-Control', 'no-store');
    expect(response.text).toBe('');
    expect(response.headers['content-type']).toBeUndefined();
    expectContractResponse('logout', response);

    const expiredRefresh = await refresh(current.refreshToken).expect(401);
    expectContractResponse('refreshSession', expiredRefresh);
    const remaining = await refresh(other.refreshToken).expect(200);
    expectContractResponse('refreshSession', remaining);
    const repeated = await logout(current.accessToken)
      .expect(401)
      .expect('WWW-Authenticate', 'Bearer');
    expectContractResponse('logout', repeated);

    const audit = await database.query(
      `SELECT s.revoked_at IS NOT NULL AS revoked, a.action, a.result
       FROM public.identity_sessions s
       JOIN public.identity_audit_events a ON a.target_user_id = s.user_id AND a.actor_user_id = s.user_id
       WHERE s.access_token_digest = $1 AND a.request_id = $2`,
      [digest(current.accessToken), 'logout-success'],
    );
    expect(audit.rows).toEqual([
      { revoked: true, action: 'session.logged_out', result: 'success' },
    ]);
  });

  test('rejects a missing, malformed, unknown or wrong token type with the same Bearer challenge', async () => {
    const { current } = await newSessions();
    const headers = [
      undefined,
      'Basic Zm9vOmJhcg==',
      'Bearer malformed',
      `Bearer ${randomBytes(32).toString('base64url')}`,
      `Bearer ${current.refreshToken}`,
    ];
    let errorBody: unknown;
    for (const authorization of headers) {
      const operation = request(logoutApp.getHttpServer())
        .post(logoutPath)
        .set('X-Request-Id', 'logout-unauthorized');
      if (authorization) operation.set('Authorization', authorization);
      const response = await operation.expect(401).expect('WWW-Authenticate', 'Bearer');
      expectContractResponse('logout', response);
      errorBody ??= response.body;
      expect(response.body).toEqual(errorBody);
    }
    const valid = await logout(current.accessToken).expect(204);
    expectContractResponse('logout', valid);
  });

  test('rejects expired or superseded access tokens without revoking the current refresh session', async () => {
    const { current } = await newSessions();
    await database.query(
      `UPDATE public.identity_sessions
       SET created_at = now() - interval '1 hour', access_expires_at = now() - interval '1 second'
       WHERE access_token_digest = $1`,
      [digest(current.accessToken)],
    );
    const expired = await logout(current.accessToken).expect(401);
    expectContractResponse('logout', expired);
    const rotated = await refresh(current.refreshToken).expect(200);
    expectContractResponse('refreshSession', rotated);
    const superseded = await logout(current.accessToken).expect(401);
    expectContractResponse('logout', superseded);
    const loggedOut = await logout(rotated.body.data.accessToken).expect(204);
    expectContractResponse('logout', loggedOut);
  });

  test('rejects a request body and ineligible account without mutating either session', async () => {
    const { current, other } = await newSessions();
    const body = await logout(current.accessToken)
      .send({ accessToken: other.accessToken })
      .expect(400);
    expectContractResponse('logout', body);
    await database.query("UPDATE public.identity_users SET status = 'suspended' WHERE id = $1", [
      current.user.id,
    ]);
    const suspended = await logout(current.accessToken).expect(403);
    expectContractResponse('logout', suspended);
    const active = await database.query(
      'SELECT 1 FROM public.identity_sessions WHERE user_id = $1 AND revoked_at IS NULL',
      [current.user.id],
    );
    expect(active.rowCount).toBe(2);
  });

  test('revokes a session at most once when logout requests race', async () => {
    const { current } = await newSessions();
    const responses = await Promise.all([
      logout(current.accessToken, 'logout-race-a'),
      logout(current.accessToken, 'logout-race-b'),
    ]);
    expect(responses.map(({ status }) => status).sort()).toEqual([204, 401]);
    for (const response of responses) expectContractResponse('logout', response);
    const audit = await database.query(
      "SELECT 1 FROM public.identity_audit_events WHERE target_user_id = $1 AND action = 'session.logged_out'",
      [current.user.id],
    );
    expect(audit.rowCount).toBe(1);
  });

  test('serializes a concurrent refresh and logout of the same session', async () => {
    const { current } = await newSessions();
    const [loggedOut, rotated] = await Promise.all([
      logout(current.accessToken, 'logout-refresh-race'),
      refresh(current.refreshToken),
    ]);
    expectContractResponse('logout', loggedOut);
    expectContractResponse('refreshSession', rotated);
    if (rotated.status === 200) {
      expect(loggedOut.status).toBe(401);
      const replacement = await logout(rotated.body.data.accessToken).expect(204);
      expectContractResponse('logout', replacement);
    } else {
      expect([loggedOut.status, rotated.status]).toEqual([204, 401]);
    }
  });

  test('returns a safe contract error on persistence failure and limits requests by connection source', async () => {
    const isolated = await startApi(testDatabaseUrl, 'test');
    const fault = jest
      .spyOn(isolated.get(DatabaseService), 'revokeAccessSession')
      .mockRejectedValueOnce(new Error('private database error'));
    try {
      const response = await request(isolated.getHttpServer())
        .post(logoutPath)
        .set('Authorization', `Bearer ${randomBytes(32).toString('base64url')}`)
        .expect(500);
      expectContractResponse('logout', response);
      expect(response.text).not.toContain('private database error');

      for (let attempt = 1; attempt < logoutAttemptsPerSource; attempt++) {
        await request(isolated.getHttpServer())
          .post(logoutPath)
          .set('X-Forwarded-For', `192.0.2.${attempt}`)
          .expect(401);
      }
      const limited = await request(isolated.getHttpServer()).post(logoutPath).expect(429);
      expectContractResponse('logout', limited);
    } finally {
      fault.mockRestore();
      await isolated.close();
    }
  });
});

describe('Sprint 1 password reset requests', () => {
  let resetApp: INestApplication;

  beforeAll(async () => {
    resetApp = await startApi(testDatabaseUrl, 'test');
  });
  afterAll(async () => {
    await resetApp?.close();
  });

  function newRequestId() {
    const requestId = randomUUID();
    passwordResetRequestIds.push(requestId);
    return requestId;
  }

  function reset(email: string, requestId: string, target = resetApp) {
    return request(target.getHttpServer())
      .post(forgotPasswordPath)
      .set('X-Request-Id', requestId)
      .send({ email });
  }

  async function createAccount(status: 'active' | 'suspended' | 'pending_verification') {
    const account = registrationInput();
    const registration = await request(resetApp.getHttpServer())
      .post(registerPath)
      .send(account)
      .expect(201);
    const { id } = registration.body.data.user;
    await database.query(
      'UPDATE public.identity_users SET status = $2, email_verified = $3 WHERE id = $1',
      [id, status, status !== 'pending_verification'],
    );
    return { id, ...account };
  }

  test('returns the same 202 for all eligible and ineligible inputs, with one durable receipt per request', async () => {
    const active = await createAccount('active');
    const pending = await createAccount('pending_verification');
    const suspended = await createAccount('suspended');
    const unknown = registrationInput();
    const requestId = newRequestId();

    let expectedBody: unknown;
    for (const email of [
      active.email.toUpperCase(),
      pending.email,
      suspended.email,
      unknown.email,
    ]) {
      const response = await reset(email, requestId)
        .expect(202)
        .expect('X-Request-Id', requestId)
        .expect('Cache-Control', 'no-store');
      expectContractResponse('requestPasswordReset', response);
      expectedBody ??= response.body;
      expect(response.body).toEqual(expectedBody);
      expect(response.text).not.toContain(email);
    }

    const persisted = await database.query(
      'SELECT user_id FROM public.identity_password_reset_requests WHERE request_id = $1',
      [requestId],
    );
    expect(persisted.rows).toHaveLength(4);
    expect(persisted.rows.filter(({ user_id }) => user_id !== null)).toEqual([
      { user_id: active.id },
    ]);
  });

  test('leaves the original password and issued session usable after a reset request', async () => {
    const active = await createAccount('active');
    const before = await database.query(
      'SELECT id FROM public.identity_sessions WHERE user_id = $1 AND revoked_at IS NULL',
      [active.id],
    );
    expect(before.rowCount).toBe(1);
    const response = await reset(active.email, newRequestId()).expect(202);
    expectContractResponse('requestPasswordReset', response);

    const signedIn = await request(resetApp.getHttpServer())
      .post(loginPath)
      .send({ identifier: active.email, password: active.password })
      .expect(200);
    expectContractResponse('login', signedIn);
    const existing = await database.query(
      'SELECT id FROM public.identity_sessions WHERE id = $1 AND revoked_at IS NULL',
      [before.rows[0].id],
    );
    expect(existing.rows).toEqual(before.rows);
  });

  test('rejects invalid payloads without recording an intake row', async () => {
    const requestId = newRequestId();
    for (const body of [
      {},
      { email: 'invalid' },
      { email: 25 },
      { email: 'local@example.test', extra: true },
    ]) {
      const response = await request(resetApp.getHttpServer())
        .post(forgotPasswordPath)
        .set('X-Request-Id', requestId)
        .send(body)
        .expect(400);
      expectContractResponse('requestPasswordReset', response);
    }
    const result = await database.query(
      'SELECT 1 FROM public.identity_password_reset_requests WHERE request_id = $1',
      [requestId],
    );
    expect(result.rowCount).toBe(0);
  });

  test('keeps production intake disabled and returns a safe error if storage fails', async () => {
    const isolated = await startApi(testDatabaseUrl, 'test');
    const production = await startApi(testDatabaseUrl, 'production');
    const fault = jest
      .spyOn(isolated.get(DatabaseService), 'queuePasswordResetRequest')
      .mockRejectedValueOnce(new Error('private database error'));
    const email = registrationInput().email;
    try {
      const disabled = await reset(email, newRequestId(), production).expect(403);
      expectContractResponse('requestPasswordReset', disabled);
      const failed = await reset(email, newRequestId(), isolated).expect(500);
      expectContractResponse('requestPasswordReset', failed);
      expect(failed.text).not.toContain('private database error');
    } finally {
      fault.mockRestore();
      await Promise.all([isolated.close(), production.close()]);
    }
  });

  test('bounds repeated requests by normalized email and connection source', async () => {
    const isolated = await startApi(testDatabaseUrl, 'test');
    const email = registrationInput().email;
    try {
      for (let attempt = 0; attempt < passwordResetRequestsPerEmail; attempt++) {
        const accepted = await reset(email, newRequestId(), isolated).expect(202);
        expectContractResponse('requestPasswordReset', accepted);
      }
      const repeated = await reset(email.toUpperCase(), newRequestId(), isolated).expect(429);
      expectContractResponse('requestPasswordReset', repeated);
      for (
        let attempt = passwordResetRequestsPerEmail + 1;
        attempt < passwordResetRequestsPerSource;
        attempt++
      ) {
        await request(isolated.getHttpServer())
          .post(forgotPasswordPath)
          .set('X-Forwarded-For', `192.0.2.${attempt + 1}`)
          .send({})
          .expect(400);
      }
      const source = await reset(registrationInput().email, newRequestId(), isolated).expect(429);
      expectContractResponse('requestPasswordReset', source);
    } finally {
      await isolated.close();
    }
  });
});

describe('Sprint 1 password reset confirmation', () => {
  let confirmApp: INestApplication;
  const digest = (value: string) => createHash('sha256').update(value).digest('hex');

  beforeAll(async () => {
    confirmApp = await startApi(testDatabaseUrl, 'test');
  });
  afterAll(async () => {
    await confirmApp?.close();
  });

  async function openRecovery() {
    const input = registrationInput();
    const registered = await request(confirmApp.getHttpServer())
      .post(registerPath)
      .send(input)
      .expect(201);
    const { id } = registered.body.data.user;
    await database.query(
      "UPDATE public.identity_users SET status = 'active', email_verified = true WHERE id = $1",
      [id],
    );
    return { ...input, id, session: registered.body.data };
  }

  async function intake(account: { id: string; email: string }) {
    const requestId = randomUUID();
    passwordResetRequestIds.push(requestId);
    await request(confirmApp.getHttpServer())
      .post(forgotPasswordPath)
      .set('X-Request-Id', requestId)
      .send({ email: account.email })
      .expect(202);
    const receipts = await database.query<{ id: string }>(
      'SELECT id FROM public.identity_password_reset_requests WHERE request_id = $1 AND user_id = $2',
      [requestId, account.id],
    );
    const [receipt] = receipts.rows;
    assert.ok(receipt);
    return receipt.id;
  }

  async function issue(account: { id: string; email: string }, expired = false) {
    const token = randomBytes(32).toString('base64url');
    const receiptId = await intake(account);
    const issued = new Date(Date.now() - 120_000);
    const expires = new Date(Date.now() + (expired ? -1000 : 300_000));
    await database.query(
      `INSERT INTO public.identity_password_reset_tokens
           (token_digest, password_reset_request_id, recipient_email_digest, issued_at, expires_at)
         VALUES ($1, $2, $3, $4, $5)`,
      [digest(token), receiptId, digest(account.email), issued, expires],
    );
    return token;
  }

  function confirm(token: string, newPassword = randomUUID(), requestId = 'password-reset-e2e') {
    return request(confirmApp.getHttpServer())
      .post(resetPasswordPath)
      .set('X-Request-Id', requestId)
      .send({ token, newPassword });
  }

  test('consumes one digest, changes the password, revokes sessions, and supersedes older intake', async () => {
    const account = await openRecovery();
    const anotherSession = await request(confirmApp.getHttpServer())
      .post(loginPath)
      .send({ identifier: account.email, password: account.password })
      .expect(200);
    const token = await issue(account);
    const other = await issue(account);
    const waiting = await intake(account);
    const newPassword = randomUUID();

    const response = await confirm(token, newPassword)
      .expect(200)
      .expect('X-Request-Id', 'password-reset-e2e')
      .expect('Cache-Control', 'no-store');
    expectContractResponse('resetPassword', response);
    expect(response.body.meta.requestId).toBe('password-reset-e2e');
    expect(response.text).not.toContain(token);
    expect(response.text).not.toContain(newPassword);

    const audit = await database.query(
      `SELECT t.consumed_at IS NOT NULL AS consumed, a.action, a.result
       FROM public.identity_password_reset_tokens t
       JOIN public.identity_password_reset_requests r ON r.id = t.password_reset_request_id
       JOIN public.identity_audit_events a ON a.target_user_id = r.user_id AND a.actor_user_id = r.user_id
       WHERE t.token_digest = $1 AND a.request_id = $2`,
      [digest(token), 'password-reset-e2e'],
    );
    expect(audit.rows).toEqual([
      { consumed: true, action: 'account.password_reset', result: 'success' },
    ]);
    const outstanding = await database.query(
      'SELECT invalidated_at IS NOT NULL AS superseded FROM public.identity_password_reset_requests WHERE id = $1',
      [waiting],
    );
    expect(outstanding.rows).toEqual([{ superseded: true }]);
    const sessions = await database.query(
      'SELECT 1 FROM public.identity_sessions WHERE user_id = $1 AND revoked_at IS NULL',
      [account.id],
    );
    expect(sessions.rowCount).toBe(0);

    for (const denied of [token, other]) {
      const replay = await confirm(denied).expect(401);
      expectContractResponse('resetPassword', replay);
    }
    for (const original of [account.session, anotherSession.body.data]) {
      await request(confirmApp.getHttpServer())
        .post(refreshPath)
        .send({ refreshToken: original.refreshToken })
        .expect(401);
    }
    await request(confirmApp.getHttpServer())
      .post(loginPath)
      .send({ identifier: account.email, password: account.password })
      .expect(401);
    await request(confirmApp.getHttpServer())
      .post(loginPath)
      .send({ identifier: account.email, password: newPassword })
      .expect(200);
  });

  test('allows one winner for concurrent confirmation of the same token', async () => {
    const account = await openRecovery();
    const token = await issue(account);
    const candidates = [randomUUID(), randomUUID()] as const;
    const responses = await Promise.all(
      candidates.map((password) => confirm(token, password, randomUUID())),
    );
    expect(responses.map(({ status }) => status).sort()).toEqual([200, 401]);
    for (const response of responses) expectContractResponse('resetPassword', response);
    const result = await database.query<{ password_hash: string }>(
      'SELECT password_hash FROM public.identity_users WHERE id = $1',
      [account.id],
    );
    const row = result.rows[0];
    const successfulIndex = responses[0]?.status === 200 ? 0 : 1;
    assert.ok(row);
    await expect(verify(row.password_hash, candidates[successfulIndex])).resolves.toBe(true);
    const audit = await database.query(
      "SELECT 1 FROM public.identity_audit_events WHERE target_user_id = $1 AND action = 'account.password_reset'",
      [account.id],
    );
    expect(audit.rowCount).toBe(1);
  });

  test('uses the same error for unknown, expired, and changed-recipient tokens', async () => {
    const account = await openRecovery();
    const expired = await issue(account, true);
    const changed = await issue(account);
    const differentEmail = registrationInput().email;
    await database.query('UPDATE public.identity_users SET email = $2 WHERE id = $1', [
      account.id,
      differentEmail,
    ]);
    let expectedBody: unknown;
    for (const token of [randomUUID(), expired, changed]) {
      const response = await confirm(token, randomUUID(), 'password-reset-rejected').expect(401);
      expectContractResponse('resetPassword', response);
      expectedBody ??= response.body;
      expect(response.body).toEqual(expectedBody);
    }
  });

  test('rejects malformed requests and keeps production confirmation disabled', async () => {
    for (const payload of [
      {},
      { token: '', newPassword: 'short' },
      { token: 5, newPassword: randomUUID() },
    ]) {
      const response = await request(confirmApp.getHttpServer())
        .post(resetPasswordPath)
        .send(payload)
        .expect(400);
      expectContractResponse('resetPassword', response);
    }
    const production = await startApi(testDatabaseUrl, 'production');
    try {
      const response = await request(production.getHttpServer())
        .post(resetPasswordPath)
        .send({ token: randomUUID(), newPassword: randomUUID() })
        .expect(403);
      expectContractResponse('resetPassword', response);
    } finally {
      await production.close();
    }
  });

  test('returns a safe error on storage failure and rate-limits attempts by connection source', async () => {
    const isolated = await startApi(testDatabaseUrl, 'test');
    const fault = jest
      .spyOn(isolated.get(DatabaseService), 'findPasswordResetTarget')
      .mockRejectedValueOnce(new Error('private database error'));
    try {
      const response = await request(isolated.getHttpServer())
        .post(resetPasswordPath)
        .send({ token: randomUUID(), newPassword: randomUUID() })
        .expect(500);
      expectContractResponse('resetPassword', response);
      expect(response.text).not.toContain('private database error');
      for (let attempt = 1; attempt < resetPasswordAttemptsPerSource; attempt++) {
        await request(isolated.getHttpServer())
          .post(resetPasswordPath)
          .set('X-Forwarded-For', `192.0.2.${attempt + 1}`)
          .send({})
          .expect(400);
      }
      const limited = await request(isolated.getHttpServer())
        .post(resetPasswordPath)
        .send({ token: randomUUID(), newPassword: randomUUID() })
        .expect(429);
      expectContractResponse('resetPassword', limited);
    } finally {
      fault.mockRestore();
      await isolated.close();
    }
  });
});

describe('Sprint 1 email verification', () => {
  let verificationApp: INestApplication;
  const path = '/api/v1/auth/verify-email';
  const digest = (value: string) => createHash('sha256').update(value).digest('hex');

  beforeAll(async () => {
    verificationApp = await startApi(testDatabaseUrl, 'test');
  });
  afterAll(async () => {
    await verificationApp?.close();
  });

  async function register() {
    const payload = registrationInput();
    const registration = await request(verificationApp.getHttpServer())
      .post(registerPath)
      .send(payload)
      .expect(201);
    return { ...payload, id: registration.body.data.user.id };
  }

  async function issue(user: { id: string; email: string }, expired = false) {
    const token = randomBytes(32).toString('base64url');
    await database.query(
      `INSERT INTO public.identity_email_verification_tokens
        (token_digest, user_id, recipient_email_digest, issued_at, expires_at)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        digest(token),
        user.id,
        digest(user.email),
        new Date(Date.now() - 60_000),
        new Date(Date.now() + (expired ? -1000 : 300_000)),
      ],
    );
    return token;
  }

  function verifyToken(token: string, requestId = 'verify-email-e2e') {
    return request(verificationApp.getHttpServer())
      .post(path)
      .set('X-Request-Id', requestId)
      .send({ token });
  }

  test('consumes a token once, activates the account and retires sibling tokens', async () => {
    const user = await register();
    const token = await issue(user);
    const sibling = await issue(user);
    const responses = await Promise.all([
      verifyToken(token, 'verify-email-race-a'),
      verifyToken(token, 'verify-email-race-b'),
    ]);
    expect(responses.map(({ status }) => status).sort()).toEqual([200, 401]);
    for (const response of responses) expectContractResponse('verifyEmail', response);
    const issued = responses.find(({ status }) => status === 200);
    assert.ok(issued);
    expect(issued.body.meta.requestId).toBe(issued.headers['x-request-id']);
    expect(issued.headers['cache-control']).toBe('no-store');
    expect(issued.text).not.toContain(token);
    expectContractResponse('verifyEmail', await verifyToken(sibling).expect(401));

    const account = await database.query(
      'SELECT status, email_verified FROM public.identity_users WHERE id = $1',
      [user.id],
    );
    expect(account.rows).toEqual([{ status: 'active', email_verified: true }]);
    const tokens = await database.query(
      `SELECT token_digest, consumed_at IS NOT NULL AS consumed, invalidated_at IS NOT NULL AS invalidated
       FROM public.identity_email_verification_tokens WHERE user_id = $1`,
      [user.id],
    );
    expect(tokens.rows).toEqual(
      expect.arrayContaining([
        { token_digest: digest(token), consumed: true, invalidated: false },
        { token_digest: digest(sibling), consumed: false, invalidated: true },
      ]),
    );
    expect(tokens.rowCount).toBe(2);
    const audit = await database.query(
      'SELECT action, request_id FROM public.identity_audit_events WHERE target_user_id = $1 AND actor_user_id = $1 AND action = $2',
      [user.id, 'account.email_verified'],
    );
    expect(audit.rows).toEqual([
      { action: 'account.email_verified', request_id: issued.headers['x-request-id'] },
    ]);
  });

  test('gives unknown, expired, changed-recipient and suspended cases the same 401', async () => {
    const user = await register();
    const expired = await issue(user, true);
    const changed = await issue(user);
    const suspended = await register();
    const ineligible = await issue(suspended);
    await database.query('UPDATE public.identity_users SET email = $2 WHERE id = $1', [
      user.id,
      registrationInput().email,
    ]);
    await database.query("UPDATE public.identity_users SET status = 'suspended' WHERE id = $1", [
      suspended.id,
    ]);
    let expectedBody: unknown;
    for (const token of [randomUUID(), expired, changed, ineligible]) {
      const response = await verifyToken(token).expect(401);
      expectContractResponse('verifyEmail', response);
      expectedBody ??= response.body;
      expect(response.body).toEqual(expectedBody);
    }
    const result = await database.query(
      'SELECT 1 FROM public.identity_email_verification_tokens WHERE user_id = ANY($1) AND consumed_at IS NOT NULL',
      [[user.id, suspended.id]],
    );
    expect(result.rowCount).toBe(0);
  });

  test('rejects malformed input and disables verification in production by default', async () => {
    for (const body of [{}, { token: 4 }, { token: randomUUID(), extra: true }]) {
      const response = await request(verificationApp.getHttpServer())
        .post(path)
        .send(body)
        .expect(400);
      expectContractResponse('verifyEmail', response);
    }
    const production = await startApi(testDatabaseUrl, 'production');
    try {
      const response = await request(production.getHttpServer())
        .post(path)
        .send({ token: randomUUID() })
        .expect(403);
      expectContractResponse('verifyEmail', response);
    } finally {
      await production.close();
    }
  });

  test('returns a safe storage error and bounds attempts by source', async () => {
    const isolated = await startApi(testDatabaseUrl, 'test');
    const fault = jest
      .spyOn(isolated.get(DatabaseService), 'consumeEmailVerificationToken')
      .mockRejectedValueOnce(new Error('private database error'));
    try {
      const failure = await request(isolated.getHttpServer())
        .post(path)
        .send({ token: randomUUID() })
        .expect(500);
      expectContractResponse('verifyEmail', failure);
      expect(failure.text).not.toContain('private database error');
      for (let attempt = 1; attempt < verifyEmailAttemptsPerSource; attempt++) {
        await request(isolated.getHttpServer())
          .post(path)
          .set('X-Forwarded-For', `192.0.2.${attempt}`)
          .send({})
          .expect(400);
      }
      const limited = await request(isolated.getHttpServer())
        .post(path)
        .send({ token: randomUUID() })
        .expect(429);
      expectContractResponse('verifyEmail', limited);
    } finally {
      fault.mockRestore();
      await isolated.close();
    }
  });
});

describe('Sprint 1 verification resend', () => {
  let resendApp: INestApplication;

  beforeAll(async () => {
    resendApp = await startApi(testDatabaseUrl, 'test');
  });
  afterAll(async () => {
    await resendApp?.close();
  });

  function newRequestId() {
    const requestId = randomUUID();
    verificationResendRequestIds.push(requestId);
    return requestId;
  }

  function resend(email: string, requestId: string, target = resendApp) {
    return request(target.getHttpServer())
      .post(resendVerificationPath)
      .set('X-Request-Id', requestId)
      .send({ email });
  }

  async function createAccount(status: 'active' | 'suspended' | 'pending_verification') {
    const account = registrationInput();
    const registration = await request(resendApp.getHttpServer())
      .post(registerPath)
      .send(account)
      .expect(201);
    const { id } = registration.body.data.user;
    await database.query(
      'UPDATE public.identity_users SET status = $2, email_verified = $3 WHERE id = $1',
      [id, status, status !== 'pending_verification'],
    );
    return { id, ...account };
  }

  test('returns the same 202 for all eligible and ineligible inputs, with one durable receipt per request', async () => {
    const active = await createAccount('active');
    const pending = await createAccount('pending_verification');
    const suspended = await createAccount('suspended');
    const unknown = registrationInput();
    const requestId = newRequestId();

    let expectedBody: unknown;
    for (const email of [
      active.email.toUpperCase(),
      pending.email,
      suspended.email,
      unknown.email,
    ]) {
      const response = await resend(email, requestId)
        .expect(202)
        .expect('X-Request-Id', requestId)
        .expect('Cache-Control', 'no-store');
      expectContractResponse('resendVerification', response);
      expectedBody ??= response.body;
      expect(response.body).toEqual(expectedBody);
      expect(response.text).not.toContain(email);
    }

    const persisted = await database.query(
      'SELECT user_id FROM public.identity_verification_resend_requests WHERE request_id = $1',
      [requestId],
    );
    expect(persisted.rows).toHaveLength(4);
    expect(persisted.rows.filter(({ user_id }) => user_id !== null)).toEqual([
      { user_id: pending.id },
    ]);
  });

  test('leaves a previously issued verification token usable', async () => {
    const pending = await createAccount('pending_verification');
    const token = randomBytes(32).toString('base64url');
    const digest = (value: string) => createHash('sha256').update(value).digest('hex');
    await database.query(
      `INSERT INTO public.identity_email_verification_tokens
         (token_digest, user_id, recipient_email_digest, issued_at, expires_at)
       VALUES ($1, $2, $3, now(), now() + interval '5 minutes')`,
      [digest(token), pending.id, digest(pending.email)],
    );
    expectContractResponse(
      'resendVerification',
      await resend(pending.email, newRequestId()).expect(202),
    );
    const verification = await request(resendApp.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({ token })
      .expect(200);
    expectContractResponse('verifyEmail', verification);
  });

  test('rejects invalid payloads without recording an intake row', async () => {
    const requestId = newRequestId();
    for (const body of [
      {},
      { email: 'invalid' },
      { email: 25 },
      { email: 'local@example.test', extra: true },
    ]) {
      const response = await request(resendApp.getHttpServer())
        .post(resendVerificationPath)
        .set('X-Request-Id', requestId)
        .send(body)
        .expect(400);
      expectContractResponse('resendVerification', response);
    }
    const result = await database.query(
      'SELECT 1 FROM public.identity_verification_resend_requests WHERE request_id = $1',
      [requestId],
    );
    expect(result.rowCount).toBe(0);
  });

  test('keeps production intake disabled and returns a safe error if storage fails', async () => {
    const isolated = await startApi(testDatabaseUrl, 'test');
    const production = await startApi(testDatabaseUrl, 'production');
    const fault = jest
      .spyOn(isolated.get(DatabaseService), 'queueVerificationResend')
      .mockRejectedValueOnce(new Error('private database error'));
    const email = registrationInput().email;
    try {
      const disabled = await resend(email, newRequestId(), production).expect(403);
      expectContractResponse('resendVerification', disabled);
      const failed = await resend(email, newRequestId(), isolated).expect(500);
      expectContractResponse('resendVerification', failed);
      expect(failed.text).not.toContain('private database error');
    } finally {
      fault.mockRestore();
      await Promise.all([isolated.close(), production.close()]);
    }
  });

  test('bounds repeated requests by normalized email and connection source', async () => {
    const isolated = await startApi(testDatabaseUrl, 'test');
    const email = registrationInput().email;
    try {
      for (let attempt = 0; attempt < verificationResendsPerEmail; attempt++) {
        const accepted = await resend(email, newRequestId(), isolated).expect(202);
        expectContractResponse('resendVerification', accepted);
      }
      const repeated = await resend(email.toUpperCase(), newRequestId(), isolated).expect(429);
      expectContractResponse('resendVerification', repeated);
      for (
        let attempt = verificationResendsPerEmail + 1;
        attempt < verificationResendsPerSource;
        attempt++
      ) {
        await request(isolated.getHttpServer())
          .post(resendVerificationPath)
          .set('X-Forwarded-For', `192.0.2.${attempt + 1}`)
          .send({})
          .expect(400);
      }
      const source = await resend(registrationInput().email, newRequestId(), isolated).expect(429);
      expectContractResponse('resendVerification', source);
    } finally {
      await isolated.close();
    }
  });
});

describe('Sprint 1 current user profile', () => {
  let profileApp: INestApplication;

  beforeAll(async () => {
    profileApp = await startApi(testDatabaseUrl, 'test');
  });
  afterAll(async () => {
    await profileApp?.close();
  });

  async function register() {
    const response = await request(profileApp.getHttpServer())
      .post(registerPath)
      .send(registrationInput())
      .expect(201);
    return response.body.data;
  }

  function profile(application = profileApp) {
    return request(application.getHttpServer()).get('/api/v1/users/me');
  }

  function authenticatedProfile(accessToken: string) {
    return profile().set('Authorization', `Bearer ${accessToken}`);
  }

  test('returns only the current account even if a different account is supplied', async () => {
    const current = await register();
    const other = await register();
    const response = await authenticatedProfile(current.accessToken)
      .query({ userId: other.user.id })
      .set('X-Request-Id', 'profile-e2e')
      .expect(200)
      .expect('X-Request-Id', 'profile-e2e')
      .expect('Cache-Control', 'no-store');
    expectContractResponse('getCurrentUser', response);
    expect(response.body).toEqual({
      success: true,
      data: current.user,
      meta: { requestId: 'profile-e2e' },
    });
  });

  test('returns the same Bearer challenge for missing, malformed, unknown and refresh credentials', async () => {
    const { refreshToken } = await register();
    const headers = [
      undefined,
      'Basic Zm9vOmJhcg==',
      'Bearer malformed',
      `Bearer ${randomBytes(32).toString('base64url')}`,
      `Bearer ${refreshToken}`,
    ];
    let errorBody: unknown;
    for (const authorization of headers) {
      const operation = profile().set('X-Request-Id', 'profile-unauthorized');
      if (authorization) operation.set('Authorization', authorization);
      const response = await operation.expect(401).expect('WWW-Authenticate', 'Bearer');
      expectContractResponse('getCurrentUser', response);
      errorBody ??= response.body;
      expect(response.body).toEqual(errorBody);
    }
  });

  test('rejects expired, superseded and revoked access credentials', async () => {
    const current = await register();
    await database.query(
      `UPDATE public.identity_sessions
       SET created_at = now() - interval '1 hour', access_expires_at = now() - interval '1 second'
       WHERE access_token_digest = $1`,
      [createHash('sha256').update(current.accessToken).digest('hex')],
    );
    expectContractResponse(
      'getCurrentUser',
      await authenticatedProfile(current.accessToken).expect(401),
    );
    const rotated = await request(profileApp.getHttpServer())
      .post(refreshPath)
      .send({ refreshToken: current.refreshToken })
      .expect(200);
    expectContractResponse(
      'getCurrentUser',
      await authenticatedProfile(current.accessToken).expect(401),
    );
    const replacement = rotated.body.data.accessToken;
    expectContractResponse('getCurrentUser', await authenticatedProfile(replacement).expect(200));
    await request(profileApp.getHttpServer())
      .post(logoutPath)
      .set('Authorization', `Bearer ${replacement}`)
      .expect(204);
    expectContractResponse('getCurrentUser', await authenticatedProfile(replacement).expect(401));
  });

  test('denies an otherwise valid session when the account is suspended', async () => {
    const { user, accessToken } = await register();
    await database.query("UPDATE public.identity_users SET status = 'suspended' WHERE id = $1", [
      user.id,
    ]);
    expectContractResponse('getCurrentUser', await authenticatedProfile(accessToken).expect(403));
  });

  test('returns the documented errors for a malformed request ID and an unexpected lookup failure', async () => {
    const invalid = await profile().set('X-Request-Id', 'x'.repeat(129)).expect(400);
    expectContractResponse('getCurrentUser', invalid);

    const { accessToken } = await register();
    const lookup = jest
      .spyOn(profileApp.get(DatabaseService), 'findAccessSessionUser')
      .mockRejectedValueOnce(new Error('profile database diagnostic'));
    try {
      const failure = await authenticatedProfile(accessToken).expect(500);
      expectContractResponse('getCurrentUser', failure);
      expect(failure.text).not.toContain('profile database diagnostic');
    } finally {
      lookup.mockRestore();
    }
  });

  test('limits repeated requests from the connection source', async () => {
    const isolated = await startApi(testDatabaseUrl, 'test');
    try {
      for (let attempt = 0; attempt < accessSessionAttemptsPerSource; attempt += 1) {
        await profile(isolated)
          .set('X-Forwarded-For', `192.0.2.${attempt + 1}`)
          .expect(401);
      }
      expectContractResponse('getCurrentUser', await profile(isolated).expect(429));
    } finally {
      await isolated.close();
    }
  });
});

describe('Sprint 1 update current user profile', () => {
  const path = '/api/v1/users/me';
  let profileApp: INestApplication;

  beforeAll(async () => {
    profileApp = await startApi(testDatabaseUrl, 'test');
  });
  afterAll(async () => {
    await profileApp?.close();
  });

  async function register() {
    const response = await request(profileApp.getHttpServer())
      .post(registerPath)
      .send(registrationInput())
      .expect(201);
    return response.body.data;
  }

  function patchProfile(accessToken: string, application = profileApp) {
    return request(application.getHttpServer())
      .patch(path)
      .set('Authorization', `Bearer ${accessToken}`);
  }

  test('updates only the session owner, preserves omitted fields and writes correlated audit events', async () => {
    const { user, accessToken } = await register();
    const other = await register();
    const changed = { firstName: 'Ọlá', phoneNumber: '+2348012345678' };
    const response = await patchProfile(accessToken)
      .query({ userId: other.user.id })
      .set('X-Request-Id', 'profile-write-test')
      .send(changed)
      .expect(200)
      .expect('X-Request-Id', 'profile-write-test')
      .expect('Cache-Control', 'no-store');
    expectContractResponse('updateCurrentUser', response);
    expect(response.body).toEqual({
      success: true,
      data: { ...user, ...changed, updatedAt: response.body.data.updatedAt },
      meta: { requestId: 'profile-write-test' },
    });
    expect(Date.parse(response.body.data.updatedAt)).toBeGreaterThan(Date.parse(user.updatedAt));

    const cleared = await patchProfile(accessToken).send({ phoneNumber: null }).expect(200);
    expectContractResponse('updateCurrentUser', cleared);
    expect(cleared.body.data).toMatchObject({ firstName: changed.firstName, phoneNumber: null });

    const readProfile = (token: string) =>
      request(profileApp.getHttpServer())
        .get(path)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
    expect((await readProfile(accessToken)).body.data).toEqual(cleared.body.data);
    expect((await readProfile(other.accessToken)).body.data).toEqual(other.user);

    const audit = await database.query(
      `SELECT actor_user_id, target_user_id, action, result, request_id
       FROM public.identity_audit_events WHERE target_user_id = $1 AND action = 'user.profile_updated'
       ORDER BY id`,
      [user.id],
    );
    expect(audit.rows).toEqual(
      ['profile-write-test', cleared.body.meta.requestId].map((requestId) => ({
        actor_user_id: user.id,
        target_user_id: user.id,
        action: 'user.profile_updated',
        result: 'success',
        request_id: requestId,
      })),
    );
  });

  test('rejects invalid and non-editable input without persisting profile or audit changes', async () => {
    const { user, accessToken } = await register();
    for (const body of [
      {},
      [],
      { firstName: '' },
      { lastName: 'a'.repeat(101) },
      { firstName: null },
      { phoneNumber: 100 },
      { firstName: 'Changed', email: 'alternate@example.test' },
      { lastName: 'Changed', status: 'active', emailVerified: true },
      '{"firstName":"Changed","__proto__":{"status":"active"}}',
    ]) {
      const response = await patchProfile(accessToken).type('json').send(body).expect(400);
      expectContractResponse('updateCurrentUser', response);
    }
    const nonJson = await patchProfile(accessToken)
      .type('form')
      .send({ firstName: 'Changed' })
      .expect(400);
    expectContractResponse('updateCurrentUser', nonJson);
    const invalidText = await patchProfile(accessToken)
      .send({ firstName: 'Invalid\u0000name' })
      .expect(422);
    expectContractResponse('updateCurrentUser', invalidText);

    const response = await request(profileApp.getHttpServer())
      .get(path)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(response.body.data).toEqual(user);
    const audit = await database.query(
      "SELECT id FROM public.identity_audit_events WHERE target_user_id = $1 AND action = 'user.profile_updated'",
      [user.id],
    );
    expect(audit.rowCount).toBe(0);
  });

  test('accepts a 100-code-point name and preserves disjoint concurrent updates', async () => {
    const { accessToken } = await register();
    const firstName = '🙂'.repeat(100);
    const writes = await Promise.all([
      patchProfile(accessToken).send({ firstName }).expect(200),
      patchProfile(accessToken).send({ lastName: 'Concurrent' }).expect(200),
    ]);
    for (const response of writes) expectContractResponse('updateCurrentUser', response);
    const current = await request(profileApp.getHttpServer())
      .get(path)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(current.body.data).toMatchObject({ firstName, lastName: 'Concurrent' });
  });

  test('rejects missing and invalid credentials and authorizes only eligible accounts', async () => {
    const { user, accessToken, refreshToken } = await register();
    const changes = { firstName: 'Rejected' };
    const missing = await request(profileApp.getHttpServer())
      .patch(path)
      .send(changes)
      .expect(401)
      .expect('WWW-Authenticate', 'Bearer');
    expectContractResponse('updateCurrentUser', missing);

    const rejected = await patchProfile(refreshToken).send(changes).expect(401);
    expectContractResponse('updateCurrentUser', rejected);
    await database.query("UPDATE public.identity_users SET status = 'closed' WHERE id = $1", [
      user.id,
    ]);
    const forbidden = await patchProfile(accessToken).send(changes).expect(403);
    expectContractResponse('updateCurrentUser', forbidden);
  });

  test('rejects an access token after logout', async () => {
    const { accessToken } = await register();
    await request(profileApp.getHttpServer())
      .post(logoutPath)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(204);
    const rejected = await patchProfile(accessToken).send({ lastName: 'Rejected' }).expect(401);
    expectContractResponse('updateCurrentUser', rejected);
  });

  test('returns a safe error when the profile update fails', async () => {
    const { accessToken } = await register();
    const update = jest
      .spyOn(profileApp.get(DatabaseService), 'updateAccessSessionUser')
      .mockRejectedValueOnce(new Error('private profile diagnostic'));
    try {
      const response = await patchProfile(accessToken).send({ firstName: 'Rejected' }).expect(500);
      expectContractResponse('updateCurrentUser', response);
      expect(response.text).not.toContain('private profile diagnostic');
    } finally {
      update.mockRestore();
    }
  });

  test('shares the connection-source rate limit between profile reads and writes', async () => {
    const isolated = await startApi(testDatabaseUrl, 'test');
    try {
      for (let attempt = 0; attempt < accessSessionAttemptsPerSource; attempt += 1) {
        await request(isolated.getHttpServer()).get(path).expect(401);
      }
      const rejected = await patchProfile('invalid', isolated)
        .send({ firstName: 'Rejected' })
        .expect(429);
      expectContractResponse('updateCurrentUser', rejected);
    } finally {
      await isolated.close();
    }
  });
});

describe('Sprint 2 sessions and organizations', () => {
  const token = () => randomBytes(32).toString('base64url');
  const digest = (v: string) => createHash('sha256').update(v).digest('hex');
  async function seedUser(prefix = 's2') {
    const id = randomUUID();
    const email = `${prefix}-${randomUUID()}@example.test`;
    registrationEmails.push(email);
    const now = new Date();
    await database.query(
      `INSERT INTO public.identity_users (id,email,phone_number,first_name,last_name,password_hash,status,email_verified,created_at,updated_at)
       VALUES ($1,$2,NULL,'S2','User','x','active',true,$3,$3)`,
      [id, email, now.toISOString()],
    );
    return { id, email };
  }
  async function seedSession(userId: string) {
    const access = token();
    const refresh = token();
    const sessionId = randomUUID();
    const now = new Date();
    await database.query(
      `INSERT INTO public.identity_sessions (id,user_id,access_token_digest,refresh_token_digest,access_expires_at,refresh_expires_at,created_at,last_seen_at,user_agent,ip_address)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$7,'jest','127.0.0.1')`,
      [
        sessionId,
        userId,
        digest(access),
        digest(refresh),
        new Date(now.getTime() + 600000).toISOString(),
        new Date(now.getTime() + 604800000).toISOString(),
        now.toISOString(),
      ],
    );
    return { sessionId, accessToken: access };
  }
  async function registerAndLogin(prefix = 's2') {
    const user = await seedUser(prefix);
    const session = await seedSession(user.id);
    return {
      email: user.email,
      password: 'n/a',
      accessToken: session.accessToken,
      user: { id: user.id, email: user.email },
    };
  }
  const auth = <T extends { set(field: string, val: string): T }>(t: T, tokenValue: string) =>
    t.set('Authorization', `Bearer ${tokenValue}`);

  test('lists current user sessions and rejects unauthenticated/invalid cursor', async () => {
    const { accessToken, user } = await registerAndLogin('sess');
    const ok = await auth(
      request(app.getHttpServer())
        .get('/api/v1/users/me/sessions')
        .set('X-Request-Id', 'sess-list'),
      accessToken,
    ).expect(200);
    expectContractResponse('listMySessions', ok);
    expect(ok.body.data.sessions.length).toBeGreaterThan(0);
    expect(ok.body.data.sessions.some((s: { current: boolean }) => s.current === true)).toBe(true);
    expect(ok.body.meta.requestId).toBe('sess-list');

    const bad = await auth(
      request(app.getHttpServer()).get('/api/v1/users/me/sessions?limit=0'),
      accessToken,
    ).expect(400);
    expectContractResponse('listMySessions', bad);

    const unauth = await request(app.getHttpServer()).get('/api/v1/users/me/sessions').expect(401);
    expectContractResponse('listMySessions', unauth);
    expect(unauth.headers['www-authenticate']).toBe('Bearer');

    await database.query("UPDATE public.identity_users SET status='suspended' WHERE id=$1", [
      user.id,
    ]);
    expectContractResponse(
      'listMySessions',
      await auth(request(app.getHttpServer()).get('/api/v1/users/me/sessions'), accessToken).expect(
        403,
      ),
    );
  });

  test('revokes a session, handles missing/foreign session, and audits revocation', async () => {
    const a = await registerAndLogin('rev-a');
    const b = await registerAndLogin('rev-b');
    const list = await auth(
      request(app.getHttpServer()).get('/api/v1/users/me/sessions'),
      a.accessToken,
    ).expect(200);
    const sessionId = list.body.data.sessions[0].id;
    const extraSession = await seedSession(a.user.id);
    expectContractResponse(
      'revokeMySession',
      await auth(
        request(app.getHttpServer()).delete(`/api/v1/users/me/sessions/${extraSession.sessionId}`),
        a.accessToken,
      ).expect(204),
    );
    const repeatedRevoke = await auth(
      request(app.getHttpServer()).delete(`/api/v1/users/me/sessions/${extraSession.sessionId}`),
      a.accessToken,
    ).expect(409);
    expectContractResponse('revokeMySession', repeatedRevoke);
    const unauthList = await request(app.getHttpServer())
      .delete(`/api/v1/users/me/sessions/${sessionId}`)
      .expect(401);
    expectContractResponse('revokeMySession', unauthList);
    // foreign session cannot be revoked (hidden as not found)
    const foreign = await auth(
      request(app.getHttpServer()).delete(`/api/v1/users/me/sessions/${sessionId}`),
      b.accessToken,
    ).expect(404);
    expectContractResponse('revokeMySession', foreign);
    // invalid uuid
    const bad = await auth(
      request(app.getHttpServer()).delete('/api/v1/users/me/sessions/not-a-uuid'),
      a.accessToken,
    ).expect(400);
    expectContractResponse('revokeMySession', bad);
    // revoke own
    const del = await auth(
      request(app.getHttpServer())
        .delete(`/api/v1/users/me/sessions/${sessionId}`)
        .set('X-Request-Id', 'revoke-ok'),
      a.accessToken,
    ).expect(204);
    expectContractResponse('revokeMySession', del);
    // revoked session no longer usable
    const unauth = await auth(
      request(app.getHttpServer()).get('/api/v1/users/me/sessions'),
      a.accessToken,
    ).expect(401);
    expectContractResponse('listMySessions', unauth);
    // missing after revoke
    const missing = await auth(
      request(app.getHttpServer()).delete(`/api/v1/users/me/sessions/${randomUUID()}`),
      b.accessToken,
    ).expect(404);
    expectContractResponse('revokeMySession', missing);
    await database.query("UPDATE public.identity_users SET status='suspended' WHERE id=$1", [
      b.user.id,
    ]);
    expectContractResponse(
      'revokeMySession',
      await auth(
        request(app.getHttpServer()).delete(`/api/v1/users/me/sessions/${randomUUID()}`),
        b.accessToken,
      ).expect(403),
    );
    const audit = await database.query(
      "SELECT action,result,request_id FROM public.identity_audit_events WHERE request_id='revoke-ok'",
    );
    expect(audit.rows).toContainEqual({
      action: 'session.logged_out',
      result: 'success',
      request_id: 'revoke-ok',
    });
  });

  test('creates/lists/gets/updates organizations with tenant isolation', async () => {
    const owner = await registerAndLogin('org-owner');
    const outsider = await registerAndLogin('org-outsider');
    const create = await auth(
      request(app.getHttpServer()).post('/api/v1/organizations').set('X-Request-Id', 'org-create'),
      owner.accessToken,
    )
      .send({ legalName: 'Acme Ltd', type: 'vendor', tradingName: 'Acme' })
      .expect(201);
    expectContractResponse('createOrganization', create);
    const orgId = create.body.data.id;
    expect(create.body.data.status).toBe('pending_verification');
    const audit = await database.query(
      "SELECT action,result,request_id FROM public.identity_audit_events WHERE request_id='org-create'",
    );
    expect(audit.rows).toContainEqual({
      action: 'organization.created',
      result: 'success',
      request_id: 'org-create',
    });

    const duplicateCreate = await auth(
      request(app.getHttpServer()).post('/api/v1/organizations'),
      owner.accessToken,
    )
      .send({ legalName: '  acme   ltd ', type: 'vendor' })
      .expect(409);
    expectContractResponse('createOrganization', duplicateCreate);

    const secondOrg = await auth(
      request(app.getHttpServer()).post('/api/v1/organizations'),
      owner.accessToken,
    )
      .send({ legalName: 'Other Ltd', type: 'vendor' })
      .expect(201);
    expectContractResponse('createOrganization', secondOrg);
    const secondOrgId = secondOrg.body.data.id;

    const noAuthCreate = await request(app.getHttpServer())
      .post('/api/v1/organizations')
      .send({ legalName: 'X Co', type: 'vendor' })
      .expect(401);
    expectContractResponse('createOrganization', noAuthCreate);
    const badCreate = await auth(
      request(app.getHttpServer()).post('/api/v1/organizations'),
      owner.accessToken,
    )
      .send({ legalName: 'A' })
      .expect(400);
    expectContractResponse('createOrganization', badCreate);
    const suspendedCreator = await registerAndLogin('org-suspended');
    await database.query("UPDATE public.identity_users SET status='suspended' WHERE email=$1", [
      suspendedCreator.email,
    ]);
    expectContractResponse(
      'createOrganization',
      await auth(
        request(app.getHttpServer()).post('/api/v1/organizations'),
        suspendedCreator.accessToken,
      )
        .send({ legalName: 'Nope Org', type: 'vendor' })
        .expect(403),
    );

    const list = await auth(
      request(app.getHttpServer()).get('/api/v1/organizations'),
      owner.accessToken,
    ).expect(200);
    expectContractResponse('listOrganizations', list);
    expect(list.body.data.organizations.some((o: { id: string }) => o.id === orgId)).toBe(true);
    expectContractResponse(
      'listOrganizations',
      await request(app.getHttpServer()).get('/api/v1/organizations').expect(401),
    );
    expectContractResponse(
      'listOrganizations',
      await auth(
        request(app.getHttpServer()).get('/api/v1/organizations'),
        suspendedCreator.accessToken,
      ).expect(403),
    );

    const get = await auth(
      request(app.getHttpServer()).get(`/api/v1/organizations/${orgId}`),
      owner.accessToken,
    ).expect(200);
    expectContractResponse('getOrganization', get);
    expectContractResponse(
      'getOrganization',
      await request(app.getHttpServer()).get(`/api/v1/organizations/${orgId}`).expect(401),
    );
    expectContractResponse(
      'getOrganization',
      await auth(
        request(app.getHttpServer()).get(`/api/v1/organizations/${orgId}`),
        suspendedCreator.accessToken,
      ).expect(403),
    );

    const hidden = await auth(
      request(app.getHttpServer()).get(`/api/v1/organizations/${orgId}`),
      outsider.accessToken,
    ).expect(404);
    expectContractResponse('getOrganization', hidden);

    const patch = await auth(
      request(app.getHttpServer())
        .patch(`/api/v1/organizations/${orgId}`)
        .set('X-Request-Id', 'org-update'),
      owner.accessToken,
    )
      .send({ tradingName: 'Acme Updated' })
      .expect(200);
    expectContractResponse('updateOrganization', patch);
    expect(patch.body.data.tradingName).toBe('Acme Updated');

    const auditUpdate = await database.query(
      "SELECT action,result,request_id FROM public.identity_audit_events WHERE request_id='org-update'",
    );
    expect(auditUpdate.rows).toContainEqual({
      action: 'organization.updated',
      result: 'success',
      request_id: 'org-update',
    });

    const badPatch = await auth(
      request(app.getHttpServer()).patch(`/api/v1/organizations/${orgId}`),
      owner.accessToken,
    )
      .send({})
      .expect(400);
    expectContractResponse('updateOrganization', badPatch);

    const forbidden = await auth(
      request(app.getHttpServer()).patch(`/api/v1/organizations/${orgId}`),
      outsider.accessToken,
    )
      .send({ tradingName: 'X' })
      .expect(404);
    expectContractResponse('updateOrganization', forbidden);
    expectContractResponse(
      'updateOrganization',
      await request(app.getHttpServer())
        .patch(`/api/v1/organizations/${orgId}`)
        .send({ tradingName: 'x' })
        .expect(401),
    );

    // insufficient role (member, not owner/admin) gets 403
    const member = await registerAndLogin('org-member');
    await database.query(
      `INSERT INTO public.organization_members (id,organization_id,user_id,role,status,created_at,updated_at) VALUES ($1,$2,(SELECT id FROM public.identity_users WHERE email=$3),'member','active',now(),now())`,
      [randomUUID(), orgId, member.email],
    );
    const roleForbidden = await auth(
      request(app.getHttpServer()).patch(`/api/v1/organizations/${orgId}`),
      member.accessToken,
    )
      .send({ tradingName: 'Nope' })
      .expect(403);
    expectContractResponse('updateOrganization', roleForbidden);

    const duplicatePatch = await auth(
      request(app.getHttpServer()).patch(`/api/v1/organizations/${secondOrgId}`),
      owner.accessToken,
    )
      .send({ legalName: ' ACME ltd ' })
      .expect(409);
    expectContractResponse('updateOrganization', duplicatePatch);
  });

  test('lists/invites/updates/removes organization members with access controls', async () => {
    const owner = await registerAndLogin('mem-owner');
    const other = await registerAndLogin('mem-other');
    const outsider = await registerAndLogin('mem-outsider');
    const org = await auth(
      request(app.getHttpServer()).post('/api/v1/organizations'),
      owner.accessToken,
    )
      .send({ legalName: 'Members Co', type: 'corporate' })
      .expect(201);
    const orgId = org.body.data.id;

    const members = await auth(
      request(app.getHttpServer()).get(`/api/v1/organizations/${orgId}/members`),
      owner.accessToken,
    ).expect(200);
    expectContractResponse('listOrganizationMembers', members);
    expect(members.body.data.members.length).toBe(1);
    expect(members.body.data.members[0].role).toBe('owner');
    const ownerMemberId = members.body.data.members[0].id;
    expectContractResponse(
      'listOrganizationMembers',
      await request(app.getHttpServer()).get(`/api/v1/organizations/${orgId}/members`).expect(401),
    );

    const noAccess = await auth(
      request(app.getHttpServer()).get(`/api/v1/organizations/${orgId}/members`),
      outsider.accessToken,
    ).expect(404);
    expectContractResponse('listOrganizationMembers', noAccess);
    const suspendedMember = await registerAndLogin('mem-suspended');
    await database.query("UPDATE public.identity_users SET status='suspended' WHERE email=$1", [
      suspendedMember.email,
    ]);
    expectContractResponse(
      'listOrganizationMembers',
      await auth(
        request(app.getHttpServer()).get(`/api/v1/organizations/${orgId}/members`),
        suspendedMember.accessToken,
      ).expect(403),
    );

    const invite = await auth(
      request(app.getHttpServer())
        .post(`/api/v1/organizations/${orgId}/members/invitations`)
        .set('X-Request-Id', 'invite-1'),
      owner.accessToken,
    )
      .send({ email: other.email, role: 'member' })
      .expect(201);
    expectContractResponse('inviteOrganizationMember', invite);
    expect(invite.body.data.status).toBe('pending');
    expectContractResponse(
      'inviteOrganizationMember',
      await request(app.getHttpServer())
        .post(`/api/v1/organizations/${orgId}/members/invitations`)
        .send({ email: other.email, role: 'member' })
        .expect(401),
    );

    const conflict = await auth(
      request(app.getHttpServer()).post(`/api/v1/organizations/${orgId}/members/invitations`),
      owner.accessToken,
    )
      .send({ email: other.email, role: 'member' })
      .expect(409);
    expectContractResponse('inviteOrganizationMember', conflict);

    const badInvite = await auth(
      request(app.getHttpServer()).post(`/api/v1/organizations/${orgId}/members/invitations`),
      owner.accessToken,
    )
      .send({ email: 'nope', role: 'member' })
      .expect(400);
    expectContractResponse('inviteOrganizationMember', badInvite);

    // add other as active member directly for role update/removal tests
    const memberId = randomUUID();
    await database.query(
      `INSERT INTO public.organization_members (id,organization_id,user_id,role,status,created_at,updated_at) VALUES ($1,$2,(SELECT id FROM public.identity_users WHERE email=$3),'member','active',now(),now())`,
      [memberId, orgId, other.email],
    );
    expectContractResponse(
      'inviteOrganizationMember',
      await auth(
        request(app.getHttpServer()).post(`/api/v1/organizations/${orgId}/members/invitations`),
        outsider.accessToken,
      )
        .send({ email: 'x@y.test', role: 'member' })
        .expect(404),
    );
    expectContractResponse(
      'inviteOrganizationMember',
      await auth(
        request(app.getHttpServer()).post(`/api/v1/organizations/${orgId}/members/invitations`),
        other.accessToken,
      )
        .send({ email: 'x2@y.test', role: 'member' })
        .expect(403),
    );

    const updated = await auth(
      request(app.getHttpServer())
        .patch(`/api/v1/organizations/${orgId}/members/${memberId}`)
        .set('X-Request-Id', 'member-update'),
      owner.accessToken,
    )
      .send({ role: 'admin' })
      .expect(200);
    expectContractResponse('updateOrganizationMember', updated);
    expect(updated.body.data.role).toBe('admin');
    expectContractResponse(
      'updateOrganizationMember',
      await request(app.getHttpServer())
        .patch(`/api/v1/organizations/${orgId}/members/${memberId}`)
        .send({ role: 'viewer' })
        .expect(401),
    );
    expectContractResponse(
      'updateOrganizationMember',
      await auth(
        request(app.getHttpServer()).patch(`/api/v1/organizations/${orgId}/members/${memberId}`),
        owner.accessToken,
      )
        .send({})
        .expect(400),
    );

    const forbidden = await auth(
      request(app.getHttpServer()).patch(`/api/v1/organizations/${orgId}/members/${memberId}`),
      outsider.accessToken,
    )
      .send({ role: 'viewer' })
      .expect(404);
    expectContractResponse('updateOrganizationMember', forbidden);

    const memberOnly = await registerAndLogin('mem-only');
    await database.query(
      `INSERT INTO public.organization_members (id,organization_id,user_id,role,status,created_at,updated_at) VALUES ($1,$2,(SELECT id FROM public.identity_users WHERE email=$3),'member','active',now(),now())`,
      [randomUUID(), orgId, memberOnly.email],
    );
    expectContractResponse(
      'updateOrganizationMember',
      await auth(
        request(app.getHttpServer()).patch(`/api/v1/organizations/${orgId}/members/${memberId}`),
        memberOnly.accessToken,
      )
        .send({ role: 'viewer' })
        .expect(403),
    );

    const ownerRoleConflict = await auth(
      request(app.getHttpServer()).patch(`/api/v1/organizations/${orgId}/members/${ownerMemberId}`),
      owner.accessToken,
    )
      .send({ role: 'viewer' })
      .expect(409);
    expectContractResponse('updateOrganizationMember', ownerRoleConflict);

    expectContractResponse(
      'removeOrganizationMember',
      await request(app.getHttpServer())
        .delete(`/api/v1/organizations/${orgId}/members/${memberId}`)
        .expect(401),
    );
    expectContractResponse(
      'removeOrganizationMember',
      await auth(
        request(app.getHttpServer()).delete(`/api/v1/organizations/${orgId}/members/${memberId}`),
        memberOnly.accessToken,
      ).expect(403),
    );

    const remove = await auth(
      request(app.getHttpServer())
        .delete(`/api/v1/organizations/${orgId}/members/${memberId}`)
        .set('X-Request-Id', 'member-remove'),
      owner.accessToken,
    ).expect(204);
    expectContractResponse('removeOrganizationMember', remove);

    const missing = await auth(
      request(app.getHttpServer()).delete(`/api/v1/organizations/${orgId}/members/${randomUUID()}`),
      owner.accessToken,
    ).expect(404);
    expectContractResponse('removeOrganizationMember', missing);

    const ownerRemoveConflict = await auth(
      request(app.getHttpServer()).delete(
        `/api/v1/organizations/${orgId}/members/${ownerMemberId}`,
      ),
      owner.accessToken,
    ).expect(409);
    expectContractResponse('removeOrganizationMember', ownerRemoveConflict);
  });
});
describe('Sprint 3 verification and credit assessment', () => {
  let s3App: INestApplication;
  const token = () => randomBytes(32).toString('base64url');
  const digest = (v: string) => createHash('sha256').update(v).digest('hex');

  beforeAll(async () => {
    s3App = await startApi(testDatabaseUrl, 'test');
  });

  afterAll(async () => {
    await s3App?.close();
  });

  async function seedUser(prefix = 's3') {
    const id = randomUUID();
    const email = `${prefix}-${randomUUID()}@example.test`;
    registrationEmails.push(email);
    const now = new Date();
    await database.query(
      `INSERT INTO public.identity_users (id,email,phone_number,first_name,last_name,password_hash,status,email_verified,created_at,updated_at)
       VALUES ($1,$2,NULL,'S3','User','x','active',true,$3,$3)`,
      [id, email, now.toISOString()],
    );
    return { id, email };
  }

  async function seedSession(userId: string) {
    const access = token();
    const refresh = token();
    const sessionId = randomUUID();
    const now = new Date();
    await database.query(
      `INSERT INTO public.identity_sessions (id,user_id,access_token_digest,refresh_token_digest,access_expires_at,refresh_expires_at,created_at,last_seen_at,user_agent,ip_address)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$7,'jest','127.0.0.1')`,
      [
        sessionId,
        userId,
        digest(access),
        digest(refresh),
        new Date(now.getTime() + 600000).toISOString(),
        new Date(now.getTime() + 604800000).toISOString(),
        now.toISOString(),
      ],
    );
    return { sessionId, accessToken: access };
  }

  async function registerAndLogin(prefix = 's3') {
    const user = await seedUser(prefix);
    const session = await seedSession(user.id);
    return { accessToken: session.accessToken, user };
  }

  async function seedOrg(ownerUserId: string) {
    const organizationId = randomUUID();
    const now = new Date().toISOString();
    await database.query(
      `INSERT INTO public.organizations (id,legal_name,legal_name_normalized,trading_name,type,registration_number,status,created_at,updated_at)
       VALUES ($1,'S3 Org','s3 org',NULL,'vendor',NULL,'active',$2,$2)`,
      [organizationId, now],
    );
    await database.query(
      `INSERT INTO public.organization_members (id,organization_id,user_id,role,status,created_at,updated_at)
       VALUES ($1,$2,$3,'owner','active',$4,$4)`,
      [randomUUID(), organizationId, ownerUserId, now],
    );
    return organizationId;
  }

  async function seedOrgMember(organizationId: string, userId: string, role: string) {
    const now = new Date().toISOString();
    await database.query(
      `INSERT INTO public.organization_members (id,organization_id,user_id,role,status,created_at,updated_at)
       VALUES ($1,$2,$3,$4,'active',$5,$5)`,
      [randomUUID(), organizationId, userId, role, now],
    );
  }

  async function seedDocument(
    subjectType: 'user' | 'organization',
    subjectId: string,
    status = 'available',
  ) {
    const documentId = randomUUID();
    const owner = token();
    const now = new Date();
    await database.query(
      `INSERT INTO public.verification_documents
        (id,owner_user_id,subject_type,subject_id,file_name,content_type,size_bytes,purpose,upload_token_digest,status,upload_expires_at,created_at,updated_at)
       VALUES ($1,$2,$3,$4,'kyc.pdf','application/pdf',1024,'kyc',$5,$6,$7,$8,$8)`,
      [
        documentId,
        subjectId,
        subjectType,
        subjectId,
        digest(owner),
        status,
        new Date(now.getTime() + 600000).toISOString(),
        now.toISOString(),
      ],
    );
    return documentId;
  }

  const auth = <T extends { set(field: string, val: string): T }>(t: T, tokenValue: string) =>
    t.set('Authorization', `Bearer ${tokenValue}`);

  test('submits verification with document and tenant checks, then lists and gets it', async () => {
    const owner = await registerAndLogin('s3-verify');
    const outsider = await registerAndLogin('s3-verify-out');
    const documentId = await seedDocument('user', owner.user.id);
    const foreignDocumentId = await seedDocument('user', outsider.user.id);
    const payload = {
      subjectType: 'user',
      subjectId: owner.user.id,
      verificationType: 'identity',
      documentIds: [documentId],
    };
    const path = '/api/v1/verification/submissions';

    const created = await auth(
      request(s3App.getHttpServer()).post(path).set('X-Request-Id', 's3-submit'),
      owner.accessToken,
    )
      .send(payload)
      .expect(202);
    expectContractResponse('submitVerification', created);
    expect(created.body.meta.requestId).toBe('s3-submit');
    expect(created.body.data).toMatchObject({
      subjectType: 'user',
      subjectId: owner.user.id,
      verificationType: 'identity',
      status: 'submitted',
      documentIds: [documentId],
    });
    const audit = await database.query(
      "SELECT action,result,request_id FROM public.identity_audit_events WHERE request_id='s3-submit'",
    );
    expect(audit.rows).toContainEqual({
      action: 'verification.submitted',
      result: 'success',
      request_id: 's3-submit',
    });

    expectContractResponse(
      'submitVerification',
      await auth(request(s3App.getHttpServer()).post(path), owner.accessToken)
        .send(payload)
        .expect(409),
    );
    expectContractResponse(
      'submitVerification',
      await auth(request(s3App.getHttpServer()).post(path), owner.accessToken)
        .send({ ...payload, documentIds: [] })
        .expect(400),
    );
    expectContractResponse(
      'submitVerification',
      await request(s3App.getHttpServer()).post(path).send(payload).expect(401),
    );
    expectContractResponse(
      'submitVerification',
      await auth(request(s3App.getHttpServer()).post(path), owner.accessToken)
        .send({ ...payload, documentIds: [foreignDocumentId] })
        .expect(422),
    );

    const list = await auth(
      request(s3App.getHttpServer()).get(path).set('X-Request-Id', 's3-submit-list'),
      owner.accessToken,
    ).expect(200);
    expectContractResponse('listVerificationSubmissions', list);
    expect(list.body.meta.requestId).toBe('s3-submit-list');
    expect(
      list.body.data.submissions.some((item: { id: string }) => item.id === created.body.data.id),
    ).toBe(true);
    expectContractResponse(
      'listVerificationSubmissions',
      await request(s3App.getHttpServer()).get(path).expect(401),
    );

    const submissionPath = `${path}/${created.body.data.id}`;
    const fetched = await auth(
      request(s3App.getHttpServer()).get(submissionPath).set('X-Request-Id', 's3-submit-get'),
      owner.accessToken,
    ).expect(200);
    expectContractResponse('getVerificationSubmission', fetched);
    expect(fetched.body.meta.requestId).toBe('s3-submit-get');
    expect(fetched.body.data.documentIds).toEqual([documentId]);
    expectContractResponse(
      'getVerificationSubmission',
      await request(s3App.getHttpServer()).get(submissionPath).expect(401),
    );
    expectContractResponse(
      'getVerificationSubmission',
      await auth(request(s3App.getHttpServer()).get(submissionPath), outsider.accessToken).expect(
        404,
      ),
    );

    await database.query("UPDATE public.identity_users SET status='suspended' WHERE id=$1", [
      owner.user.id,
    ]);
    expectContractResponse(
      'submitVerification',
      await auth(request(s3App.getHttpServer()).post(path), owner.accessToken)
        .send(payload)
        .expect(403),
    );
    expectContractResponse(
      'listVerificationSubmissions',
      await auth(request(s3App.getHttpServer()).get(path), owner.accessToken).expect(403),
    );
    expectContractResponse(
      'getVerificationSubmission',
      await auth(request(s3App.getHttpServer()).get(submissionPath), owner.accessToken).expect(403),
    );
  });

  test('creates a short-lived upload intent without persisting the raw URL or token', async () => {
    const owner = await registerAndLogin('s3-upload');
    const path = '/api/v1/verification/document-upload-intents';
    const payload = {
      fileName: 'identity.pdf',
      contentType: 'application/pdf',
      sizeBytes: 1024,
      purpose: 'kyc',
    };

    const created = await auth(
      request(s3App.getHttpServer()).post(path).set('X-Request-Id', 's3-upload-intent'),
      owner.accessToken,
    )
      .send(payload)
      .expect(201);
    expectContractResponse('createDocumentUploadIntent', created);
    expect(created.body.meta.requestId).toBe('s3-upload-intent');
    expect(created.body.data).toMatchObject({
      documentId: expect.any(String),
      requiredHeaders: { 'Content-Type': 'application/pdf' },
    });
    const upload = new URL(created.body.data.uploadUrl);
    const uploadToken = upload.searchParams.get('token');
    assert.ok(uploadToken);
    expect(upload.pathname.endsWith(`/${created.body.data.documentId}`)).toBe(true);
    const stored = await database.query<{
      upload_token_digest: string;
      status: string;
      purpose: string;
    }>(`SELECT upload_token_digest,status,purpose FROM public.verification_documents WHERE id=$1`, [
      created.body.data.documentId,
    ]);
    const [document] = stored.rows;
    assert.ok(document);
    expect(document).toMatchObject({ status: 'uploaded', purpose: 'kyc' });
    expect(document.upload_token_digest).toBe(
      createHash('sha256').update(uploadToken).digest('hex'),
    );
    expect(created.text).not.toContain(document.upload_token_digest);
    expect(document.upload_token_digest).not.toBe(uploadToken);
    const audit = await database.query(
      "SELECT action,result,request_id FROM public.identity_audit_events WHERE request_id='s3-upload-intent'",
    );
    expect(audit.rows).toContainEqual({
      action: 'verification.document_upload_intent_created',
      result: 'success',
      request_id: 's3-upload-intent',
    });

    expectContractResponse(
      'createDocumentUploadIntent',
      await auth(request(s3App.getHttpServer()).post(path), owner.accessToken)
        .send({ ...payload, sizeBytes: 0 })
        .expect(400),
    );
    expectContractResponse(
      'createDocumentUploadIntent',
      await request(s3App.getHttpServer()).post(path).send(payload).expect(401),
    );

    const conflict = jest
      .spyOn(s3App.get(DatabaseService), 'createDocumentUploadIntent')
      .mockResolvedValueOnce('conflict' as never);
    try {
      expectContractResponse(
        'createDocumentUploadIntent',
        await auth(request(s3App.getHttpServer()).post(path), owner.accessToken)
          .send(payload)
          .expect(409),
      );
    } finally {
      conflict.mockRestore();
    }

    await database.query("UPDATE public.identity_users SET status='suspended' WHERE id=$1", [
      owner.user.id,
    ]);
    expectContractResponse(
      'createDocumentUploadIntent',
      await auth(request(s3App.getHttpServer()).post(path), owner.accessToken)
        .send(payload)
        .expect(403),
    );
  });

  test('queues credit assessments with tenant isolation and safe read models', async () => {
    const owner = await registerAndLogin('s3-credit');
    const outsider = await registerAndLogin('s3-credit-out');
    const viewer = await registerAndLogin('s3-credit-viewer');
    const organizationId = await seedOrg(owner.user.id);
    await seedOrgMember(organizationId, viewer.user.id, 'viewer');
    const payload = {
      subjectType: 'organization',
      subjectId: organizationId,
      purpose: 'invoice_financing',
      applicationId: randomUUID(),
    };
    const path = '/api/v1/credit-assessments';

    const created = await auth(
      request(s3App.getHttpServer()).post(path).set('X-Request-Id', 's3-credit-create'),
      owner.accessToken,
    )
      .send(payload)
      .expect(202);
    expectContractResponse('createCreditAssessment', created);
    expect(created.body.meta.requestId).toBe('s3-credit-create');
    expect(created.body.data).toMatchObject({
      subjectType: 'organization',
      subjectId: organizationId,
      purpose: 'invoice_financing',
      status: 'queued',
      outcome: null,
      reasonCodes: [],
    });
    expect(created.body.data).not.toHaveProperty('model');
    const audit = await database.query(
      "SELECT action,result,request_id FROM public.identity_audit_events WHERE request_id='s3-credit-create'",
    );
    expect(audit.rows).toContainEqual({
      action: 'credit_assessment.requested',
      result: 'success',
      request_id: 's3-credit-create',
    });

    expectContractResponse(
      'createCreditAssessment',
      await auth(request(s3App.getHttpServer()).post(path), owner.accessToken)
        .send(payload)
        .expect(409),
    );
    expectContractResponse(
      'createCreditAssessment',
      await auth(request(s3App.getHttpServer()).post(path), owner.accessToken)
        .send({ ...payload, purpose: undefined })
        .expect(400),
    );
    expectContractResponse(
      'createCreditAssessment',
      await request(s3App.getHttpServer()).post(path).send(payload).expect(401),
    );
    expectContractResponse(
      'createCreditAssessment',
      await auth(request(s3App.getHttpServer()).post(path), viewer.accessToken)
        .send(payload)
        .expect(403),
    );

    const list = await auth(
      request(s3App.getHttpServer()).get(path).set('X-Request-Id', 's3-credit-list'),
      owner.accessToken,
    ).expect(200);
    expectContractResponse('listCreditAssessments', list);
    expect(list.body.meta.requestId).toBe('s3-credit-list');
    expect(
      list.body.data.assessments.some((item: { id: string }) => item.id === created.body.data.id),
    ).toBe(true);
    expectContractResponse(
      'listCreditAssessments',
      await request(s3App.getHttpServer()).get(path).expect(401),
    );

    const assessmentPath = `${path}/${created.body.data.id}`;
    const fetched = await auth(
      request(s3App.getHttpServer()).get(assessmentPath).set('X-Request-Id', 's3-credit-get'),
      owner.accessToken,
    ).expect(200);
    expectContractResponse('getCreditAssessment', fetched);
    expect(fetched.body.meta.requestId).toBe('s3-credit-get');
    expect(fetched.body.data.outcome).toBeNull();
    expectContractResponse(
      'getCreditAssessment',
      await request(s3App.getHttpServer()).get(assessmentPath).expect(401),
    );
    expectContractResponse(
      'getCreditAssessment',
      await auth(request(s3App.getHttpServer()).get(assessmentPath), outsider.accessToken).expect(
        404,
      ),
    );

    await database.query("UPDATE public.identity_users SET status='suspended' WHERE id=$1", [
      owner.user.id,
    ]);
    expectContractResponse(
      'listCreditAssessments',
      await auth(request(s3App.getHttpServer()).get(path), owner.accessToken).expect(403),
    );
    expectContractResponse(
      'getCreditAssessment',
      await auth(request(s3App.getHttpServer()).get(assessmentPath), owner.accessToken).expect(403),
    );
  });
});

describe('Invoice, bid, and purchase order workflows', () => {
  let s4App: INestApplication;
  let docsApp: INestApplication;
  const token = () => randomBytes(32).toString('base64url');
  const digest = (v: string) => createHash('sha256').update(v).digest('hex');

  beforeAll(async () => {
    s4App = await startApi(testDatabaseUrl, 'test');
    docsApp = await startApi(testDatabaseUrl, 'test');
  });

  afterAll(async () => {
    await docsApp?.close();
    await s4App?.close();
  });

  async function seedUser(prefix = 's4') {
    const id = randomUUID();
    const email = `${prefix}-${randomUUID()}@example.test`;
    registrationEmails.push(email);
    const now = new Date().toISOString();
    await database.query(
      `INSERT INTO public.identity_users (id,email,phone_number,first_name,last_name,password_hash,status,email_verified,created_at,updated_at)
       VALUES ($1,$2,NULL,'S4','User','x','active',true,$3,$3)`,
      [id, email, now],
    );
    return { id, email };
  }

  async function seedSession(userId: string) {
    const access = token();
    const refresh = token();
    const now = new Date();
    await database.query(
      `INSERT INTO public.identity_sessions (id,user_id,access_token_digest,refresh_token_digest,access_expires_at,refresh_expires_at,created_at,last_seen_at,user_agent,ip_address)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$7,'jest','127.0.0.1')`,
      [
        randomUUID(),
        userId,
        digest(access),
        digest(refresh),
        new Date(now.getTime() + 600000).toISOString(),
        new Date(now.getTime() + 604800000).toISOString(),
        now.toISOString(),
      ],
    );
    return { accessToken: access };
  }

  async function registerAndLogin(prefix = 's4') {
    const user = await seedUser(prefix);
    const session = await seedSession(user.id);
    return { user, accessToken: session.accessToken };
  }

  async function seedOrg(ownerUserId: string, type = 'vendor') {
    const organizationId = randomUUID();
    const now = new Date().toISOString();
    await database.query(
      `INSERT INTO public.organizations (id,legal_name,legal_name_normalized,trading_name,type,registration_number,status,created_at,updated_at)
       VALUES ($1,'S4 Org','s4 org',NULL,$2,NULL,'active',$3,$3)`,
      [organizationId, type, now],
    );
    await database.query(
      `INSERT INTO public.organization_members (id,organization_id,user_id,role,status,created_at,updated_at)
       VALUES ($1,$2,$3,'owner','active',$4,$4)`,
      [randomUUID(), organizationId, ownerUserId, now],
    );
    return organizationId;
  }

  async function seedOrgMember(organizationId: string, userId: string, role: string) {
    const now = new Date().toISOString();
    await database.query(
      `INSERT INTO public.organization_members (id,organization_id,user_id,role,status,created_at,updated_at)
       VALUES ($1,$2,$3,$4,'active',$5,$5)`,
      [randomUUID(), organizationId, userId, role, now],
    );
  }

  async function seedDocument(
    ownerUserId: string,
    subjectType: 'user' | 'organization',
    subjectId: string,
  ) {
    const documentId = randomUUID();
    const now = new Date();
    await database.query(
      `INSERT INTO public.verification_documents
        (id,owner_user_id,subject_type,subject_id,file_name,content_type,size_bytes,purpose,upload_token_digest,status,upload_expires_at,created_at,updated_at)
       VALUES ($1,$2,$3,$4,'invoice.pdf','application/pdf',1024,'invoice',$5,'available',$6,$7,$7)`,
      [
        documentId,
        ownerUserId,
        subjectType,
        subjectId,
        digest(token()),
        new Date(now.getTime() + 600000).toISOString(),
        now.toISOString(),
      ],
    );
    return documentId;
  }

  async function seedInvoice(
    organizationId: string,
    overrides: Partial<{
      status: string;
      invoiceNumber: string;
      issueDate: string;
      dueDate: string;
    }> = {},
  ) {
    const id = randomUUID();
    const now = new Date().toISOString();
    const number = overrides.invoiceNumber ?? `INV-S4-${randomUUID().slice(0, 12)}`;
    await database.query(
      `INSERT INTO public.invoices
        (id,organization_id,invoice_number,invoice_number_normalized,debtor_name,debtor_organization_id,
         issue_date,due_date,face_value,currency,status,description,created_at,updated_at)
       VALUES ($1,$2,$3,$4,'Seed Debtor',NULL,$5,$6,'1000.0000','USD',$7,NULL,$8,$8)`,
      [
        id,
        organizationId,
        number,
        number.trim().replace(/\s+/g, ' ').toLocaleLowerCase('und'),
        overrides.issueDate ?? '2026-01-01',
        overrides.dueDate ?? '2026-02-01',
        overrides.status ?? 'draft',
        now,
      ],
    );
    return id;
  }

  const createInput = (organizationId: string, invoiceNumber: string) => ({
    organizationId,
    invoiceNumber,
    debtorName: 'Example Debtor',
    issueDate: '2026-01-01',
    dueDate: '2026-02-01',
    faceValue: '1250.5000',
    currency: 'USD',
    description: 'S4 invoice',
  });

  const auth = <T extends { set(field: string, val: string): T }>(t: T, tokenValue: string) =>
    t.set('Authorization', `Bearer ${tokenValue}`);

  test('round-trips an invoice face value with more than fourteen integer digits', async () => {
    const owner = await registerAndLogin('s4-wide-value');
    const organizationId = await seedOrg(owner.user.id);
    const faceValue = '123456789012345.6789';
    const created = await auth(
      request(s4App.getHttpServer()).post('/api/v1/invoices'),
      owner.accessToken,
    )
      .send({ ...createInput(organizationId, 'INV-S4-WIDE-VALUE'), faceValue })
      .expect(201);
    expectContractResponse('createInvoice', created);
    expect(created.body.data.faceValue).toBe(faceValue);

    const stored = await auth(
      request(s4App.getHttpServer()).get(`/api/v1/invoices/${created.body.data.id}`),
      owner.accessToken,
    ).expect(200);
    expectContractResponse('getInvoice', stored);
    expect(stored.body.data.faceValue).toBe(faceValue);
  });

  test('allows only one submission when two authorized users submit the same draft', async () => {
    const owner = await registerAndLogin('s4-submit-owner');
    const finance = await registerAndLogin('s4-submit-finance');
    const organizationId = await seedOrg(owner.user.id);
    await seedOrgMember(organizationId, finance.user.id, 'finance');
    const invoiceId = await seedInvoice(organizationId);
    const documentId = await seedDocument(owner.user.id, 'organization', organizationId);
    await database.query(
      `INSERT INTO public.invoice_documents (invoice_id, document_id, document_type, attached_at)
       VALUES ($1, $2, 'invoice', now())`,
      [invoiceId, documentId],
    );

    const path = `/api/v1/invoices/${invoiceId}/submit`;
    const requestIds = [randomUUID(), randomUUID()];
    const responses = await Promise.all(
      [owner, finance].map(({ accessToken }, index) =>
        auth(request(s4App.getHttpServer()).post(path), accessToken).set(
          'X-Request-Id',
          requestIds[index]!,
        ),
      ),
    );

    expect(responses.map(({ status }) => status).sort()).toEqual([202, 409]);
    for (const response of responses) expectContractResponse('submitInvoice', response);
    const audit = await database.query(
      'SELECT request_id FROM public.identity_audit_events WHERE action = $1 AND request_id = ANY($2)',
      ['invoice.submitted', requestIds],
    );
    expect(audit.rows).toEqual([
      { request_id: responses.find(({ status }) => status === 202)!.body.meta.requestId },
    ]);
  });

  test('creates, lists, updates and submits an owned invoice with generic audit events', async () => {
    const owner = await registerAndLogin('s4-owner');
    const viewer = await registerAndLogin('s4-viewer');
    const investor = await registerAndLogin('s4-investor');
    const organizationId = await seedOrg(owner.user.id);
    await seedOrgMember(organizationId, viewer.user.id, 'viewer');
    const investorOrgId = await seedOrg(investor.user.id, 'investor');
    const documentId = await seedDocument(owner.user.id, 'organization', organizationId);
    const path = '/api/v1/invoices';
    const payload = createInput(organizationId, 'INV-S4-1001');

    const created = await auth(
      request(s4App.getHttpServer()).post(path).set('X-Request-Id', 's4-create'),
      owner.accessToken,
    )
      .send(payload)
      .expect(201);
    expectContractResponse('createInvoice', created);
    expect(created.body.meta.requestId).toBe('s4-create');
    expect(created.body.data).toMatchObject({
      organizationId,
      invoiceNumber: 'INV-S4-1001',
      debtorName: 'Example Debtor',
      faceValue: '1250.5000',
      currency: 'USD',
      status: 'draft',
      description: 'S4 invoice',
    });
    const invoiceId = created.body.data.id;
    const createAudit = await database.query(
      "SELECT action,result,request_id FROM public.identity_audit_events WHERE request_id='s4-create'",
    );
    expect(createAudit.rows).toEqual([
      { action: 'invoice.created', result: 'success', request_id: 's4-create' },
    ]);

    const listed = await auth(
      request(s4App.getHttpServer()).get(path).set('X-Request-Id', 's4-list'),
      owner.accessToken,
    ).expect(200);
    expectContractResponse('listInvoices', listed);
    expect(listed.body.meta.requestId).toBe('s4-list');
    expect(listed.body.data.invoices.map((invoice: { id: string }) => invoice.id)).toContain(
      invoiceId,
    );

    const viewerList = await auth(
      request(s4App.getHttpServer()).get(path),
      viewer.accessToken,
    ).expect(200);
    expectContractResponse('listInvoices', viewerList);

    const fetched = await auth(
      request(s4App.getHttpServer()).get(`${path}/${invoiceId}`),
      owner.accessToken,
    ).expect(200);
    expectContractResponse('getInvoice', fetched);
    expect(fetched.body.data.status).toBe('draft');

    const listedInvoiceId = await seedInvoice(organizationId, {
      status: 'listed',
      invoiceNumber: 'INV-S4-LISTED',
    });
    const investorList = await auth(
      request(s4App.getHttpServer()).get(path),
      investor.accessToken,
    ).expect(200);
    expectContractResponse('listInvoices', investorList);
    const investorIds = investorList.body.data.invoices.map(
      (invoice: { id: string }) => invoice.id,
    );
    expect(investorIds).toContain(listedInvoiceId);
    expect(investorIds).not.toContain(invoiceId);
    expect(investorOrgId).toBeTruthy();

    const investorFetched = await auth(
      request(s4App.getHttpServer()).get(`${path}/${listedInvoiceId}`),
      investor.accessToken,
    ).expect(200);
    expectContractResponse('getInvoice', investorFetched);

    const updated = await auth(
      request(s4App.getHttpServer()).patch(`${path}/${invoiceId}`).set('X-Request-Id', 's4-update'),
      owner.accessToken,
    )
      .send({ debtorName: 'Updated Debtor', dueDate: '2026-03-01', description: 'updated' })
      .expect(200);
    expectContractResponse('updateInvoice', updated);
    expect(updated.body.data).toMatchObject({
      debtorName: 'Updated Debtor',
      dueDate: '2026-03-01',
      description: 'updated',
    });
    const updateAudit = await database.query(
      "SELECT action,result,request_id FROM public.identity_audit_events WHERE request_id='s4-update'",
    );
    expect(updateAudit.rows).toEqual([
      { action: 'invoice.updated', result: 'success', request_id: 's4-update' },
    ]);

    await database.query(
      `INSERT INTO public.invoice_documents (invoice_id,document_id,document_type,attached_at)
       VALUES ($1,$2,'invoice',$3)`,
      [invoiceId, documentId, new Date().toISOString()],
    );
    const submitted = await auth(
      request(s4App.getHttpServer())
        .post(`${path}/${invoiceId}/submit`)
        .set('X-Request-Id', 's4-submit'),
      owner.accessToken,
    ).expect(202);
    expectContractResponse('submitInvoice', submitted);
    expect(submitted.body.data.status).toBe('submitted');
    const submitAudit = await database.query(
      "SELECT action,result,request_id FROM public.identity_audit_events WHERE request_id='s4-submit'",
    );
    expect(submitAudit.rows).toEqual([
      { action: 'invoice.submitted', result: 'success', request_id: 's4-submit' },
    ]);
  });

  test('rejects invalid, unauthorized, foreign and conflicting invoice creates', async () => {
    const owner = await registerAndLogin('s4-create-owner');
    const viewer = await registerAndLogin('s4-create-viewer');
    const outsider = await registerAndLogin('s4-create-outsider');
    const investor = await registerAndLogin('s4-create-investor');
    const organizationId = await seedOrg(owner.user.id);
    const investorOrgId = await seedOrg(investor.user.id, 'investor');
    await seedOrgMember(organizationId, viewer.user.id, 'viewer');
    await seedInvoice(organizationId, { invoiceNumber: '  inv-s4-dup  ' });
    const path = '/api/v1/invoices';

    expectContractResponse(
      'createInvoice',
      await auth(request(s4App.getHttpServer()).post(path), owner.accessToken)
        .send({ ...createInput(organizationId, 'INV-S4-BAD'), extra: true })
        .expect(400),
    );
    expectContractResponse(
      'createInvoice',
      await auth(request(s4App.getHttpServer()).post(path), owner.accessToken)
        .send({ ...createInput(organizationId, 'INV-S4-BAD'), invoiceNumber: undefined })
        .expect(400),
    );
    expectContractResponse(
      'createInvoice',
      await auth(request(s4App.getHttpServer()).post(path), owner.accessToken)
        .send({ ...createInput(organizationId, 'INV-S4-BAD'), dueDate: '2025-12-31' })
        .expect(422),
    );
    expectContractResponse(
      'createInvoice',
      await auth(request(s4App.getHttpServer()).post(path), owner.accessToken)
        .send({ ...createInput(organizationId, 'INV-S4-BAD'), faceValue: '0' })
        .expect(422),
    );
    expectContractResponse(
      'createInvoice',
      await auth(request(s4App.getHttpServer()).post(path), owner.accessToken)
        .send(createInput(organizationId, 'INV-S4-DUP'))
        .expect(409),
    );
    expectContractResponse(
      'createInvoice',
      await auth(request(s4App.getHttpServer()).post(path), viewer.accessToken)
        .send(createInput(organizationId, 'INV-S4-VIEWER'))
        .expect(403),
    );
    expectContractResponse(
      'createInvoice',
      await auth(request(s4App.getHttpServer()).post(path), investor.accessToken)
        .send(createInput(investorOrgId, 'INV-S4-INVESTOR'))
        .expect(403),
    );
    expectContractResponse(
      'createInvoice',
      await auth(request(s4App.getHttpServer()).post(path), outsider.accessToken)
        .send(createInput(organizationId, 'INV-S4-OUTSIDER'))
        .expect(404),
    );
    expectContractResponse(
      'createInvoice',
      await request(s4App.getHttpServer())
        .post(path)
        .send(createInput(organizationId, 'INV-S4-NOAUTH'))
        .expect(401),
    );
  });

  test('protects invoice reads, updates and submissions', async () => {
    const owner = await registerAndLogin('s4-guard-owner');
    const viewer = await registerAndLogin('s4-guard-viewer');
    const outsider = await registerAndLogin('s4-guard-outsider');
    const investor = await registerAndLogin('s4-guard-investor');
    const organizationId = await seedOrg(owner.user.id);
    await seedOrgMember(organizationId, viewer.user.id, 'viewer');
    const draftId = await seedInvoice(organizationId, { invoiceNumber: 'INV-S4-GUARD-DRAFT' });
    const submittedId = await seedInvoice(organizationId, {
      status: 'submitted',
      invoiceNumber: 'INV-S4-GUARD-SUBMITTED',
    });
    const path = '/api/v1/invoices';
    const draftPath = `${path}/${draftId}`;

    expectContractResponse(
      'listInvoices',
      await auth(request(s4App.getHttpServer()).get(`${path}?limit=0`), owner.accessToken).expect(
        400,
      ),
    );
    expectContractResponse(
      'listInvoices',
      await request(s4App.getHttpServer()).get(path).expect(401),
    );
    expectContractResponse(
      'getInvoice',
      await auth(
        request(s4App.getHttpServer()).get(`${path}/not-a-uuid`),
        owner.accessToken,
      ).expect(400),
    );
    expectContractResponse(
      'getInvoice',
      await request(s4App.getHttpServer()).get(draftPath).expect(401),
    );
    expectContractResponse(
      'getInvoice',
      await auth(request(s4App.getHttpServer()).get(draftPath), outsider.accessToken).expect(404),
    );
    expectContractResponse(
      'getInvoice',
      await auth(request(s4App.getHttpServer()).get(draftPath), investor.accessToken).expect(404),
    );

    expectContractResponse(
      'updateInvoice',
      await auth(request(s4App.getHttpServer()).patch(draftPath), owner.accessToken)
        .send({})
        .expect(400),
    );
    expectContractResponse(
      'updateInvoice',
      await request(s4App.getHttpServer()).patch(draftPath).send({ debtorName: 'x' }).expect(401),
    );
    expectContractResponse(
      'updateInvoice',
      await auth(request(s4App.getHttpServer()).patch(draftPath), viewer.accessToken)
        .send({ debtorName: 'Viewer' })
        .expect(403),
    );
    expectContractResponse(
      'updateInvoice',
      await auth(request(s4App.getHttpServer()).patch(draftPath), outsider.accessToken)
        .send({ debtorName: 'Outsider' })
        .expect(404),
    );
    expectContractResponse(
      'updateInvoice',
      await auth(request(s4App.getHttpServer()).patch(`${path}/${submittedId}`), owner.accessToken)
        .send({ debtorName: 'Submitted' })
        .expect(409),
    );
    expectContractResponse(
      'updateInvoice',
      await auth(request(s4App.getHttpServer()).patch(draftPath), owner.accessToken)
        .send({ dueDate: '2025-12-01' })
        .expect(422),
    );

    expectContractResponse(
      'submitInvoice',
      await auth(
        request(s4App.getHttpServer()).post(`${path}/not-a-uuid/submit`),
        owner.accessToken,
      ).expect(400),
    );
    expectContractResponse(
      'submitInvoice',
      await request(s4App.getHttpServer()).post(`${path}/${draftId}/submit`).expect(401),
    );
    expectContractResponse(
      'submitInvoice',
      await auth(
        request(s4App.getHttpServer()).post(`${path}/${draftId}/submit`),
        viewer.accessToken,
      ).expect(403),
    );
    expectContractResponse(
      'submitInvoice',
      await auth(
        request(s4App.getHttpServer()).post(`${path}/${draftId}/submit`),
        outsider.accessToken,
      ).expect(404),
    );
    expectContractResponse(
      'submitInvoice',
      await auth(
        request(s4App.getHttpServer()).post(`${path}/${submittedId}/submit`),
        owner.accessToken,
      ).expect(409),
    );
    expectContractResponse(
      'submitInvoice',
      await auth(
        request(s4App.getHttpServer()).post(`${draftPath}/submit`),
        owner.accessToken,
      ).expect(409),
    );

    await database.query("UPDATE public.identity_users SET status='suspended' WHERE id=$1", [
      owner.user.id,
    ]);
    expectContractResponse(
      'listInvoices',
      await auth(request(s4App.getHttpServer()).get(path), owner.accessToken).expect(403),
    );
    expectContractResponse(
      'getInvoice',
      await auth(request(s4App.getHttpServer()).get(draftPath), owner.accessToken).expect(403),
    );
    await database.query("UPDATE public.identity_users SET status='active' WHERE id=$1", [
      owner.user.id,
    ]);
  });

  test('attaches invoice documents and lists safe metadata for the owning organization', async () => {
    const owner = await registerAndLogin('s4-doc-owner');
    const viewer = await registerAndLogin('s4-doc-viewer');
    const investor = await registerAndLogin('s4-doc-investor');
    const organizationId = await seedOrg(owner.user.id);
    await seedOrgMember(organizationId, viewer.user.id, 'viewer');
    const investorOrgId = await seedOrg(investor.user.id, 'investor');
    const invoiceId = await seedInvoice(organizationId, { invoiceNumber: 'INV-S4-DOC-1' });
    const invoiceDocumentId = await seedDocument(owner.user.id, 'organization', organizationId);
    const purchaseOrderDocumentId = await seedDocument(
      owner.user.id,
      'organization',
      organizationId,
    );
    const documentsPath = `/api/v1/invoices/${invoiceId}/documents`;

    const attached = await auth(
      request(docsApp.getHttpServer()).post(documentsPath).set('X-Request-Id', 's4-attach'),
      owner.accessToken,
    )
      .send({ documentId: invoiceDocumentId, documentType: 'invoice' })
      .expect(201);
    expectContractResponse('attachInvoiceDocument', attached);
    expect(attached.body.meta.requestId).toBe('s4-attach');
    expect(attached.body.data).toMatchObject({
      id: invoiceDocumentId,
      documentType: 'invoice',
      fileName: 'invoice.pdf',
      contentType: 'application/pdf',
      status: 'available',
    });
    const audit = await database.query(
      "SELECT action,result,request_id FROM public.identity_audit_events WHERE request_id='s4-attach'",
    );
    expect(audit.rows).toEqual([
      { action: 'invoice.document_attached', result: 'success', request_id: 's4-attach' },
    ]);

    expectContractResponse(
      'attachInvoiceDocument',
      await auth(request(docsApp.getHttpServer()).post(documentsPath), owner.accessToken)
        .send({ documentId: purchaseOrderDocumentId, documentType: 'purchase_order' })
        .expect(201),
    );

    const firstPage = await auth(
      request(docsApp.getHttpServer())
        .get(`${documentsPath}?limit=1`)
        .set('X-Request-Id', 's4-docs'),
      owner.accessToken,
    ).expect(200);
    expectContractResponse('listInvoiceDocuments', firstPage);
    expect(firstPage.body.meta.requestId).toBe('s4-docs');
    expect(firstPage.body.data.documents).toHaveLength(1);
    const firstPageDocumentId = firstPage.body.data.documents[0].id as string;
    expect([invoiceDocumentId, purchaseOrderDocumentId]).toContain(firstPageDocumentId);
    expect(firstPage.body.data.page.hasMore).toBe(true);
    const cursor = firstPage.body.data.page.nextCursor as string;
    expect(cursor).toBeTruthy();

    const secondPage = await auth(
      request(docsApp.getHttpServer()).get(
        `${documentsPath}?limit=1&cursor=${encodeURIComponent(cursor)}`,
      ),
      owner.accessToken,
    ).expect(200);
    expectContractResponse('listInvoiceDocuments', secondPage);
    expect(secondPage.body.data.documents).toHaveLength(1);
    const secondPageDocumentId = secondPage.body.data.documents[0].id as string;
    expect([invoiceDocumentId, purchaseOrderDocumentId]).toContain(secondPageDocumentId);
    expect(secondPageDocumentId).not.toBe(firstPageDocumentId);
    expect(secondPage.body.data.page.hasMore).toBe(false);
    expect(secondPage.body.data.page.nextCursor).toBeNull();

    const viewerList = await auth(
      request(docsApp.getHttpServer()).get(documentsPath),
      viewer.accessToken,
    ).expect(200);
    expectContractResponse('listInvoiceDocuments', viewerList);
    expect(viewerList.body.data.documents).toHaveLength(2);
    expect(investorOrgId).toBeTruthy();

    expectContractResponse(
      'listInvoiceDocuments',
      await auth(request(docsApp.getHttpServer()).get(documentsPath), investor.accessToken).expect(
        404,
      ),
    );
  });

  test('keeps organization documents in their tenant even when the caller uploaded them', async () => {
    const owner = await registerAndLogin('s4-doc-tenant-owner');
    const organizationId = await seedOrg(owner.user.id);
    const foreignOrganizationId = await seedOrg(owner.user.id);
    const invoiceId = await seedInvoice(organizationId);
    const foreignDocumentId = await seedDocument(
      owner.user.id,
      'organization',
      foreignOrganizationId,
    );
    const personalDocumentId = await seedDocument(owner.user.id, 'user', owner.user.id);
    const path = `/api/v1/invoices/${invoiceId}/documents`;

    const rejected = await auth(request(s4App.getHttpServer()).post(path), owner.accessToken)
      .send({ documentId: foreignDocumentId, documentType: 'invoice' })
      .expect(404);
    expectContractResponse('attachInvoiceDocument', rejected);

    const attached = await auth(request(s4App.getHttpServer()).post(path), owner.accessToken)
      .send({ documentId: personalDocumentId, documentType: 'invoice' })
      .expect(201);
    expectContractResponse('attachInvoiceDocument', attached);
    const listed = await auth(request(s4App.getHttpServer()).get(path), owner.accessToken).expect(
      200,
    );
    expectContractResponse('listInvoiceDocuments', listed);
    expect(listed.body.data.documents.map(({ id }: { id: string }) => id)).toEqual([
      personalDocumentId,
    ]);
  });

  test('rejects an attachment once a concurrent submission commits', async () => {
    const owner = await registerAndLogin('s4-doc-submit-owner');
    const organizationId = await seedOrg(owner.user.id);
    const invoiceId = await seedInvoice(organizationId);
    const documentId = await seedDocument(owner.user.id, 'organization', organizationId);
    const writer = await database.connect();
    try {
      await writer.query('BEGIN');
      const process = await writer.query<{ pid: number }>('SELECT pg_backend_pid() AS pid');
      const pid = process.rows[0]!.pid;
      await writer.query("UPDATE public.invoices SET status = 'submitted' WHERE id = $1", [
        invoiceId,
      ]);
      let finished = false;
      const attachment = auth(
        request(s4App.getHttpServer()).post(`/api/v1/invoices/${invoiceId}/documents`),
        owner.accessToken,
      )
        .send({ documentId, documentType: 'invoice' })
        .then((response) => {
          finished = true;
          return response;
        });

      // Commit after the HTTP handler reaches the locked invoice or finishes without waiting.
      let waitedForInvoice = false;
      for (let attempt = 0; attempt < 100 && !finished; attempt++) {
        const blocked = await database.query(
          'SELECT 1 FROM pg_stat_activity WHERE $1 = ANY(pg_blocking_pids(pid))',
          [pid],
        );
        if (blocked.rows.length > 0) {
          waitedForInvoice = true;
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 10));
      }

      await writer.query('COMMIT');
      const response = await attachment;
      expect(waitedForInvoice).toBe(true);
      expect(response.status).toBe(409);
      expectContractResponse('attachInvoiceDocument', response);
      const links = await database.query(
        'SELECT document_id FROM public.invoice_documents WHERE invoice_id = $1',
        [invoiceId],
      );
      expect(links.rows).toEqual([]);
    } catch (error) {
      await writer.query('ROLLBACK');
      throw error;
    } finally {
      writer.release();
    }
  });

  test('rejects invalid, unauthorized, foreign, duplicate and unavailable document operations', async () => {
    const owner = await registerAndLogin('s4-doc-guard-owner');
    const viewer = await registerAndLogin('s4-doc-guard-viewer');
    const outsider = await registerAndLogin('s4-doc-guard-outsider');
    const investor = await registerAndLogin('s4-doc-guard-investor');
    const organizationId = await seedOrg(owner.user.id);
    await seedOrgMember(organizationId, viewer.user.id, 'viewer');
    const investorOrgId = await seedOrg(investor.user.id, 'investor');
    const draftId = await seedInvoice(organizationId, {
      invoiceNumber: 'INV-S4-DOC-GUARD-DRAFT',
    });
    const submittedId = await seedInvoice(organizationId, {
      status: 'submitted',
      invoiceNumber: 'INV-S4-DOC-GUARD-SUBMITTED',
    });
    const documentId = await seedDocument(owner.user.id, 'organization', organizationId);
    const submittedDocumentId = await seedDocument(owner.user.id, 'organization', organizationId);
    const foreignDocumentId = await seedDocument(investor.user.id, 'organization', investorOrgId);
    const scanningDocumentId = await seedDocument(owner.user.id, 'organization', organizationId);
    await database.query("UPDATE public.verification_documents SET status='scanning' WHERE id=$1", [
      scanningDocumentId,
    ]);
    const documentsPath = `/api/v1/invoices/${draftId}/documents`;

    expectContractResponse(
      'attachInvoiceDocument',
      await auth(request(docsApp.getHttpServer()).post(documentsPath), owner.accessToken)
        .send({ documentId, documentType: 'invoice' })
        .expect(201),
    );
    expectContractResponse(
      'attachInvoiceDocument',
      await auth(
        request(docsApp.getHttpServer()).post(`/api/v1/invoices/not-a-uuid/documents`),
        owner.accessToken,
      )
        .send({ documentId, documentType: 'invoice' })
        .expect(400),
    );
    expectContractResponse(
      'attachInvoiceDocument',
      await auth(request(docsApp.getHttpServer()).post(documentsPath), owner.accessToken)
        .send({ documentId, documentType: 'identity' })
        .expect(400),
    );
    expectContractResponse(
      'attachInvoiceDocument',
      await auth(request(docsApp.getHttpServer()).post(documentsPath), owner.accessToken)
        .send({ documentId, extra: true })
        .expect(400),
    );
    expectContractResponse(
      'attachInvoiceDocument',
      await request(docsApp.getHttpServer())
        .post(documentsPath)
        .send({ documentId, documentType: 'invoice' })
        .expect(401),
    );
    expectContractResponse(
      'attachInvoiceDocument',
      await auth(request(docsApp.getHttpServer()).post(documentsPath), viewer.accessToken)
        .send({ documentId: submittedDocumentId, documentType: 'invoice' })
        .expect(403),
    );
    expectContractResponse(
      'attachInvoiceDocument',
      await auth(request(docsApp.getHttpServer()).post(documentsPath), outsider.accessToken)
        .send({ documentId: submittedDocumentId, documentType: 'invoice' })
        .expect(404),
    );
    expectContractResponse(
      'attachInvoiceDocument',
      await auth(
        request(docsApp.getHttpServer()).post(`/api/v1/invoices/${randomUUID()}/documents`),
        owner.accessToken,
      )
        .send({ documentId: submittedDocumentId, documentType: 'invoice' })
        .expect(404),
    );
    expectContractResponse(
      'attachInvoiceDocument',
      await auth(request(docsApp.getHttpServer()).post(documentsPath), owner.accessToken)
        .send({ documentId: randomUUID(), documentType: 'invoice' })
        .expect(404),
    );
    expectContractResponse(
      'attachInvoiceDocument',
      await auth(request(docsApp.getHttpServer()).post(documentsPath), owner.accessToken)
        .send({ documentId: foreignDocumentId, documentType: 'invoice' })
        .expect(404),
    );
    expectContractResponse(
      'attachInvoiceDocument',
      await auth(request(docsApp.getHttpServer()).post(documentsPath), owner.accessToken)
        .send({ documentId: scanningDocumentId, documentType: 'invoice' })
        .expect(422),
    );
    expectContractResponse(
      'attachInvoiceDocument',
      await auth(request(docsApp.getHttpServer()).post(documentsPath), owner.accessToken)
        .send({ documentId, documentType: 'invoice' })
        .expect(409),
    );
    expectContractResponse(
      'attachInvoiceDocument',
      await auth(
        request(docsApp.getHttpServer()).post(`/api/v1/invoices/${submittedId}/documents`),
        owner.accessToken,
      )
        .send({ documentId: submittedDocumentId, documentType: 'invoice' })
        .expect(409),
    );

    expectContractResponse(
      'listInvoiceDocuments',
      await auth(
        request(docsApp.getHttpServer()).get(`${documentsPath}?limit=0`),
        owner.accessToken,
      ).expect(400),
    );
    expectContractResponse(
      'listInvoiceDocuments',
      await request(docsApp.getHttpServer()).get(documentsPath).expect(401),
    );
    expectContractResponse(
      'listInvoiceDocuments',
      await auth(request(docsApp.getHttpServer()).get(documentsPath), outsider.accessToken).expect(
        404,
      ),
    );
    expectContractResponse(
      'listInvoiceDocuments',
      await auth(request(docsApp.getHttpServer()).get(documentsPath), investor.accessToken).expect(
        404,
      ),
    );
    expectContractResponse(
      'listInvoiceDocuments',
      await auth(
        request(docsApp.getHttpServer()).get(`/api/v1/invoices/${randomUUID()}/documents`),
        owner.accessToken,
      ).expect(404),
    );

    await database.query("UPDATE public.identity_users SET status='suspended' WHERE id=$1", [
      owner.user.id,
    ]);
    expectContractResponse(
      'listInvoiceDocuments',
      await auth(request(docsApp.getHttpServer()).get(documentsPath), owner.accessToken).expect(
        403,
      ),
    );
    expectContractResponse(
      'attachInvoiceDocument',
      await auth(request(docsApp.getHttpServer()).post(documentsPath), owner.accessToken)
        .send({ documentId: submittedDocumentId, documentType: 'invoice' })
        .expect(403),
    );
    await database.query("UPDATE public.identity_users SET status='active' WHERE id=$1", [
      owner.user.id,
    ]);
  });

  async function seedBid(
    invoiceId: string,
    investorOrg: string,
    status: string,
    createdAt: string,
  ) {
    const id = randomUUID();
    await database.query(
      `INSERT INTO public.invoice_bids
       (id, invoice_id, investor_organization_id, offered_amount, currency, discount_rate, message, status, created_at)
       VALUES ($1, $2, $3, '42.5000', 'USD', '2.0000', 'private note', $4, $5)`,
      [id, invoiceId, investorOrg, status, createdAt],
    );
    return id;
  }

  describe('Sprint 5 createPurchaseOrder', () => {
    const path = '/api/v1/purchase-orders';
    let purchaseOrderApp: INestApplication;

    beforeEach(async () => {
      purchaseOrderApp = await startApi(testDatabaseUrl, 'test');
    });

    afterEach(async () => {
      await purchaseOrderApp?.close();
    });

    const post = (accessToken: string) =>
      auth(request(purchaseOrderApp.getHttpServer()).post(path), accessToken);

    const input = (organizationId: string, purchaseOrderNumber = 'PO-1') => ({
      organizationId,
      purchaseOrderNumber,
      supplierName: 'Test Supplier',
      buyerName: 'Test Buyer',
      issueDate: '2026-01-01',
      orderValue: '9007199254740993.0123',
      currency: 'NGN',
    });

    async function fixture() {
      const owner = await registerAndLogin('s5-po-owner');
      const organizationId = await seedOrg(owner.user.id);
      return { owner, organizationId };
    }

    test('creates drafts for the permitted roles with exact value, correlation, and audit', async () => {
      const { owner, organizationId } = await fixture();
      const admin = await registerAndLogin('s5-po-admin');
      const finance = await registerAndLogin('s5-po-finance');
      await seedOrgMember(organizationId, admin.user.id, 'admin');
      await seedOrgMember(organizationId, finance.user.id, 'finance');

      for (const [index, actor] of [owner, admin, finance].entries()) {
        const requestId = randomUUID();
        const payload = {
          ...input(organizationId, `PO-${index}`),
          ...(index === 0 ? {} : { expectedDeliveryDate: '2026-01-01', description: 'Draft' }),
        };
        const created = await post(actor.accessToken)
          .set('X-Request-Id', requestId)
          .send(payload)
          .expect('X-Request-Id', requestId)
          .expect(201);
        expectContractResponse('createPurchaseOrder', created);
        expect(created.body.meta.requestId).toBe(requestId);
        expect(created.body.data).toMatchObject({
          ...payload,
          expectedDeliveryDate: payload.expectedDeliveryDate ?? null,
          description: payload.description ?? null,
          status: 'draft',
        });

        const stored = await database.query(
          `SELECT organization_id, order_value::text, status, expected_delivery_date::text
           FROM public.purchase_orders WHERE id = $1`,
          [created.body.data.id],
        );
        expect(stored.rows).toEqual([
          {
            organization_id: organizationId,
            order_value: payload.orderValue,
            status: 'draft',
            expected_delivery_date: payload.expectedDeliveryDate ?? null,
          },
        ]);
        expect(
          (
            await database.query(
              `SELECT actor_user_id, action, result FROM public.identity_audit_events
             WHERE request_id = $1`,
              [requestId],
            )
          ).rows,
        ).toEqual([
          { actor_user_id: actor.user.id, action: 'purchase_order.created', result: 'success' },
        ]);
      }
    });

    test('conceals other tenants and rejects inactive organizations and ineligible roles', async () => {
      const { owner, organizationId } = await fixture();
      const outsider = await registerAndLogin('s5-po-outsider');
      const suspended = await registerAndLogin('s5-po-suspended');
      const member = await registerAndLogin('s5-po-member');
      const viewer = await registerAndLogin('s5-po-viewer');
      const inactive = await seedOrg(owner.user.id);
      const investor = await seedOrg(owner.user.id, 'investor');
      await seedOrgMember(organizationId, suspended.user.id, 'finance');
      await seedOrgMember(organizationId, member.user.id, 'member');
      await seedOrgMember(organizationId, viewer.user.id, 'viewer');
      await database.query(
        "UPDATE public.organization_members SET status = 'suspended' WHERE organization_id = $1 AND user_id = $2",
        [organizationId, suspended.user.id],
      );
      await database.query("UPDATE public.organizations SET status = 'suspended' WHERE id = $1", [
        inactive,
      ]);

      const missing = await request(purchaseOrderApp.getHttpServer())
        .post(path)
        .send(input(organizationId))
        .expect('WWW-Authenticate', 'Bearer')
        .expect(401);
      const invalid = await post(token())
        .send(input(organizationId))
        .expect('WWW-Authenticate', 'Bearer')
        .expect(401);
      expectContractResponse('createPurchaseOrder', missing);
      expectContractResponse('createPurchaseOrder', invalid);

      const requestIds = [];
      for (const [accessToken, target, status] of [
        [owner.accessToken, randomUUID(), 404],
        [outsider.accessToken, organizationId, 404],
        [suspended.accessToken, organizationId, 404],
        [member.accessToken, organizationId, 403],
        [viewer.accessToken, organizationId, 403],
        [owner.accessToken, inactive, 403],
        [owner.accessToken, investor, 403],
      ] as const) {
        const requestId = randomUUID();
        requestIds.push(requestId);
        const rejected = await post(accessToken)
          .set('X-Request-Id', requestId)
          .send(input(target))
          .expect(status);
        expectContractResponse('createPurchaseOrder', rejected);
        expect(rejected.body.meta.requestId).toBe(requestId);
      }

      expect(
        (
          await database.query(
            'SELECT id FROM public.purchase_orders WHERE organization_id = ANY($1)',
            [[organizationId, inactive, investor]],
          )
        ).rows,
      ).toEqual([]);
      expect(
        (
          await database.query(
            'SELECT request_id FROM public.identity_audit_events WHERE request_id = ANY($1)',
            [requestIds],
          )
        ).rows,
      ).toEqual([]);
    });

    test('distinguishes malformed input from invalid dates or zero amounts without side effects', async () => {
      const { owner, organizationId } = await fixture();
      const requestIds = [];
      for (const [patch, status] of [
        [{ status: 'draft' }, 400],
        [{ organizationId: 'invalid' }, 400],
        [{ supplierName: undefined }, 400],
        [{ issueDate: '2026-02-30' }, 400],
        [{ expectedDeliveryDate: null }, 400],
        [{ orderValue: 100 }, 400],
        [{ orderValue: '1.12345' }, 400],
        [{ currency: 'ngn' }, 400],
        [{ orderValue: '0.0000' }, 422],
        [{ expectedDeliveryDate: '2025-12-31' }, 422],
      ] as const) {
        const requestId = randomUUID();
        requestIds.push(requestId);
        const invalid = await post(owner.accessToken)
          .set('X-Request-Id', requestId)
          .send({ ...input(organizationId), ...patch })
          .expect(status);
        expectContractResponse('createPurchaseOrder', invalid);
      }

      expect(
        (
          await database.query('SELECT id FROM public.purchase_orders WHERE organization_id = $1', [
            organizationId,
          ])
        ).rows,
      ).toEqual([]);
      expect(
        (
          await database.query(
            'SELECT request_id FROM public.identity_audit_events WHERE request_id = ANY($1)',
            [requestIds],
          )
        ).rows,
      ).toEqual([]);
    });

    test('enforces normalized tenant-scoped uniqueness under concurrent creation', async () => {
      const { owner, organizationId } = await fixture();
      const finance = await registerAndLogin('s5-po-concurrent-finance');
      const otherOrg = await seedOrg(owner.user.id);
      await seedOrgMember(organizationId, finance.user.id, 'finance');
      const requestIds = [randomUUID(), randomUUID(), randomUUID()] as const;
      const results = await Promise.all([
        post(owner.accessToken)
          .set('X-Request-Id', requestIds[0])
          .send(input(organizationId, '  Po-Duplicate  ')),
        post(finance.accessToken)
          .set('X-Request-Id', requestIds[1])
          .send(input(organizationId, 'po-duplicate')),
        post(owner.accessToken)
          .set('X-Request-Id', requestIds[2])
          .send(input(otherOrg, 'PO-DUPLICATE')),
      ]);
      expect(
        results
          .slice(0, 2)
          .map(({ status }) => status)
          .sort(),
      ).toEqual([201, 409]);
      expect(results[2].status).toBe(201);
      for (const result of results) expectContractResponse('createPurchaseOrder', result);

      const stored = await database.query(
        'SELECT organization_id FROM public.purchase_orders WHERE organization_id = ANY($1) AND purchase_order_number_normalized = $2',
        [[organizationId, otherOrg], 'po-duplicate'],
      );
      expect(stored.rows.map(({ organization_id }) => organization_id).sort()).toEqual(
        [organizationId, otherOrg].sort(),
      );
      const audit = await database.query(
        'SELECT request_id FROM public.identity_audit_events WHERE request_id = ANY($1) AND action = $2',
        [requestIds, 'purchase_order.created'],
      );
      expect(audit.rows.map(({ request_id }) => request_id).sort()).toEqual(
        requestIds.filter((_, index) => results[index]?.status === 201).sort(),
      );
    });

    test('rolls back draft creation if the audit write fails', async () => {
      const { owner, organizationId } = await fixture();
      const requestId = 's5-po-audit-rollback';
      await database.query(
        `ALTER TABLE public.identity_audit_events ADD CONSTRAINT test_purchase_order_audit_rollback
         CHECK (request_id <> 's5-po-audit-rollback') NOT VALID`,
      );
      try {
        const failure = await post(owner.accessToken)
          .set('X-Request-Id', requestId)
          .send(input(organizationId))
          .expect(500);
        expectContractResponse('createPurchaseOrder', failure);
        expect(
          (
            await database.query(
              'SELECT id FROM public.purchase_orders WHERE organization_id = $1',
              [organizationId],
            )
          ).rows,
        ).toEqual([]);
      } finally {
        await database.query(
          'ALTER TABLE public.identity_audit_events DROP CONSTRAINT test_purchase_order_audit_rollback',
        );
      }
      const retry = await post(owner.accessToken).send(input(organizationId)).expect(201);
      expectContractResponse('createPurchaseOrder', retry);
    });

    test('applies the existing rate guard', async () => {
      for (let attempt = 0; attempt < accessSessionAttemptsPerSource; attempt++) {
        await request(purchaseOrderApp.getHttpServer()).post(path).expect(401);
      }
      const blocked = await request(purchaseOrderApp.getHttpServer()).post(path).expect(429);
      expectContractResponse('createPurchaseOrder', blocked);
    });
  });

  async function seedOrder(
    organizationId: string,
    status = 'draft',
    createdAt = '2026-01-02T03:04:05.123456Z',
    id = randomUUID(),
  ) {
    await database.query(
      `INSERT INTO public.purchase_orders
        (id, organization_id, purchase_order_number, purchase_order_number_normalized,
         supplier_name, buyer_name, issue_date, expected_delivery_date, order_value, currency,
         status, description, created_at)
       VALUES ($1::uuid, $2, $1::uuid::text, $1::uuid::text, 'Supplier', 'Buyer', '2026-01-01', NULL,
               '9007199254740993.0123', 'NGN', $3, NULL, $4)`,
      [id, organizationId, status, createdAt],
    );
    return id;
  }

  describe('Sprint 5 listPurchaseOrders', () => {
    const path = '/api/v1/purchase-orders';
    let listingApp: INestApplication;

    beforeEach(async () => {
      listingApp = await startApi(testDatabaseUrl, 'test');
    });

    afterEach(async () => {
      await listingApp?.close();
    });

    const list = (accessToken: string) =>
      auth(request(listingApp.getHttpServer()).get(path), accessToken);

    test('lists the approved roles across active vendor tenants and excludes other organizations', async () => {
      const owner = await registerAndLogin('s5-po-list-owner');
      const otherOwner = await registerAndLogin('s5-po-list-other');
      const org = await seedOrg(owner.user.id);
      const secondOrg = await seedOrg(owner.user.id);
      const foreignOrg = await seedOrg(otherOwner.user.id);
      const inactiveOrg = await seedOrg(owner.user.id);
      const investorOrg = await seedOrg(owner.user.id, 'investor');
      const suspendedMembershipOrg = await seedOrg(otherOwner.user.id);
      await seedOrgMember(suspendedMembershipOrg, owner.user.id, 'finance');
      await database.query(
        "UPDATE public.organization_members SET status = 'suspended' WHERE organization_id = $1 AND user_id = $2",
        [suspendedMembershipOrg, owner.user.id],
      );
      await database.query("UPDATE public.organizations SET status = 'suspended' WHERE id = $1", [
        inactiveOrg,
      ]);
      const visible = await Promise.all([seedOrder(org), seedOrder(secondOrg, 'approved')]);
      for (const excluded of [foreignOrg, inactiveOrg, investorOrg, suspendedMembershipOrg]) {
        await seedOrder(excluded);
      }
      for (const role of ['owner', 'admin', 'finance', 'member', 'viewer']) {
        const caller = role === 'owner' ? owner : await registerAndLogin(`s5-po-list-${role}`);
        if (role !== 'owner') {
          await seedOrgMember(org, caller.user.id, role);
          await seedOrgMember(secondOrg, caller.user.id, role);
        }
        const requestId = randomUUID();
        const result = await list(caller.accessToken)
          .set('X-Request-Id', requestId)
          .expect('X-Request-Id', requestId)
          .expect(200);
        expectContractResponse('listPurchaseOrders', result);
        expect(result.body.meta.requestId).toBe(requestId);
        expect(result.body.data.purchaseOrders.map(({ id }: { id: string }) => id).sort()).toEqual(
          [...visible].sort(),
        );
        expect(result.body.data.purchaseOrders[0]).toMatchObject({
          issueDate: '2026-01-01',
          orderValue: '9007199254740993.0123',
          expectedDeliveryDate: null,
          currency: 'NGN',
        });
        expect(result.body.data.page).toEqual({ hasMore: false, nextCursor: null });
      }
      const empty = await list(owner.accessToken).query({ status: 'cancelled' }).expect(200);
      expectContractResponse('listPurchaseOrders', empty);
      expect(empty.body.data).toEqual({
        purchaseOrders: [],
        page: { hasMore: false, nextCursor: null },
      });
    });

    test('rejects missing and invalid credentials and a caller without vendor access', async () => {
      const unauthenticated = await request(listingApp.getHttpServer())
        .get(path)
        .expect('WWW-Authenticate', 'Bearer')
        .expect(401);
      const invalid = await list(token()).expect('WWW-Authenticate', 'Bearer').expect(401);
      const actor = await registerAndLogin('s5-po-list-no-membership');
      const noMembership = await list(actor.accessToken).expect(403);
      await seedOrg(actor.user.id, 'investor');
      const investorOnly = await list(actor.accessToken).expect(403);
      for (const response of [unauthenticated, invalid, noMembership, investorOnly]) {
        expectContractResponse('listPurchaseOrders', response);
      }
    });

    test('uses timestamp and ID ordering, binds the cursor, and rechecks membership', async () => {
      const owner = await registerAndLogin('s5-po-list-pagination');
      const another = await registerAndLogin('s5-po-list-pagination-other');
      const org = await seedOrg(owner.user.id);
      const otherOrg = await seedOrg(another.user.id);
      await seedOrgMember(org, another.user.id, 'viewer');
      await seedOrgMember(otherOrg, owner.user.id, 'viewer');
      const now = '2026-01-02T03:04:05.123457Z';
      const newer = await seedOrder(org, 'draft', now);
      const atTie = await Promise.all([seedOrder(org, 'draft'), seedOrder(otherOrg, 'draft')]);
      const older = await seedOrder(otherOrg, 'draft', '2026-01-01T03:04:05.123456Z');
      const tiedOrder = [...atTie].sort().reverse();
      const first = await list(owner.accessToken).query({ status: 'draft', limit: 1 }).expect(200);
      const cursor = first.body.data.page.nextCursor as string;
      expectContractResponse('listPurchaseOrders', first);
      expect(first.body.data.page.hasMore).toBe(true);
      expect(first.body.data.purchaseOrders.map(({ id }: { id: string }) => id)).toEqual([newer]);

      const second = await list(owner.accessToken)
        .query({ status: 'draft', cursor, limit: 1 })
        .expect(200);
      expectContractResponse('listPurchaseOrders', second);
      expect(second.body.data.purchaseOrders.map(({ id }: { id: string }) => id)).toEqual([
        tiedOrder[0],
      ]);
      const tail = await list(owner.accessToken)
        .query({ status: 'draft', cursor: second.body.data.page.nextCursor, limit: 3 })
        .expect(200);
      expectContractResponse('listPurchaseOrders', tail);
      expect(tail.body.data.purchaseOrders.map(({ id }: { id: string }) => id)).toEqual([
        tiedOrder[1],
        older,
      ]);
      expect(tail.body.data.page).toEqual({ nextCursor: null, hasMore: false });

      const otherCaller = await list(another.accessToken)
        .query({ status: 'draft', cursor })
        .expect(400);
      const otherFilter = await list(owner.accessToken)
        .query({ status: 'approved', cursor })
        .expect(400);
      const tampered = await list(owner.accessToken)
        .query({ status: 'draft', cursor: (cursor[0] === 'A' ? 'B' : 'A') + cursor.slice(1) })
        .expect(400);
      for (const failure of [otherCaller, otherFilter, tampered])
        expectContractResponse('listPurchaseOrders', failure);

      const refreshed = await seedSession(owner.user.id);
      const continued = await list(refreshed.accessToken)
        .query({ status: 'draft', cursor })
        .expect(200);
      expectContractResponse('listPurchaseOrders', continued);
      expect(continued.body.data.purchaseOrders).toHaveLength(3);

      await database.query(
        "UPDATE public.organization_members SET status = 'suspended' WHERE organization_id = $1 AND user_id = $2",
        [otherOrg, owner.user.id],
      );
      const revoked = await list(owner.accessToken).query({ status: 'draft', cursor }).expect(200);
      expectContractResponse('listPurchaseOrders', revoked);
      expect(
        revoked.body.data.purchaseOrders.map(
          ({ organizationId }: { organizationId: string }) => organizationId,
        ),
      ).toEqual([org]);
    });

    test('validates query parameters and caps page sizes', async () => {
      const caller = await registerAndLogin('s5-po-list-limits');
      const org = await seedOrg(caller.user.id);
      await database.query(
        `INSERT INTO public.purchase_orders
          (id, organization_id, purchase_order_number, purchase_order_number_normalized,
           supplier_name, buyer_name, issue_date, order_value, currency, status, created_at)
         SELECT gen_random_uuid(), $1, number::text, number::text, 'Supplier', 'Buyer',
                DATE '2026-01-01', 1, 'NGN', 'draft', TIMESTAMPTZ '2026-01-02T00:00:00Z'
         FROM generate_series(1, 101) AS number`,
        [org],
      );
      const standard = await list(caller.accessToken).expect(200);
      const maximum = await list(caller.accessToken).query({ limit: 100 }).expect(200);
      expectContractResponse('listPurchaseOrders', standard);
      expectContractResponse('listPurchaseOrders', maximum);
      expect(standard.body.data.purchaseOrders).toHaveLength(20);
      expect(maximum.body.data.purchaseOrders).toHaveLength(100);
      expect(maximum.body.data.page.hasMore).toBe(true);
      for (const query of [
        'limit=0',
        'limit=101',
        'limit=1.5',
        'limit=1&limit=2',
        'status=Draft',
        'status=constructor',
        'status=draft&status=approved',
        'cursor=',
        'cursor=not-a-cursor',
        'organizationId=anything',
      ]) {
        const invalid = await list(caller.accessToken).query(query).expect(400);
        expectContractResponse('listPurchaseOrders', invalid);
      }
    });

    test('returns the approved internal error envelope on storage failure', async () => {
      const caller = await registerAndLogin('s5-po-list-storage');
      const failure = jest
        .spyOn(listingApp.get(DatabaseService), 'listPurchaseOrders')
        .mockRejectedValueOnce(new Error('hidden storage error'));
      try {
        expectContractResponse('listPurchaseOrders', await list(caller.accessToken).expect(500));
      } finally {
        failure.mockRestore();
      }
    });

    test('applies the access-session rate guard', async () => {
      for (let attempt = 0; attempt < accessSessionAttemptsPerSource; attempt++) {
        await request(listingApp.getHttpServer()).get(path).expect(401);
      }
      const blocked = await request(listingApp.getHttpServer()).get(path).expect(429);
      expectContractResponse('listPurchaseOrders', blocked);
    });
  });

  describe('Sprint 5 getPurchaseOrder', () => {
    let detailApp: INestApplication;
    const path = (id: string) => `/api/v1/purchase-orders/${id}`;
    const get = (id: string, accessToken: string) =>
      auth(request(detailApp.getHttpServer()).get(path(id)), accessToken);

    beforeEach(async () => {
      detailApp = await startApi(testDatabaseUrl, 'test');
    });

    afterEach(async () => {
      await detailApp?.close();
    });

    test('returns the contracted detail to all approved roles without filtering order status', async () => {
      const owner = await registerAndLogin('s5-po-detail-owner');
      const org = await seedOrg(owner.user.id);
      const draft = await seedOrder(org);
      const requestId = randomUUID();

      for (const role of ['owner', 'admin', 'finance', 'member', 'viewer']) {
        const actor = role === 'owner' ? owner : await registerAndLogin(`s5-po-detail-${role}`);
        if (role !== 'owner') await seedOrgMember(org, actor.user.id, role);
        const result = await get(draft, actor.accessToken)
          .set('X-Request-Id', requestId)
          .expect('X-Request-Id', requestId)
          .expect(200);
        expectContractResponse('getPurchaseOrder', result);
        expect(result.body.meta.requestId).toBe(requestId);
        expect(result.body.data).toEqual({
          id: draft,
          organizationId: org,
          purchaseOrderNumber: draft,
          supplierName: 'Supplier',
          buyerName: 'Buyer',
          issueDate: '2026-01-01',
          expectedDeliveryDate: null,
          orderValue: '9007199254740993.0123',
          currency: 'NGN',
          status: 'draft',
          description: null,
          createdAt: '2026-01-02T03:04:05.123456Z',
        });
      }

      for (const status of [
        'submitted',
        'under_review',
        'approved',
        'rejected',
        'funding',
        'funded',
        'completed',
        'cancelled',
      ]) {
        const id = await seedOrder(org, status);
        const result = await get(id, owner.accessToken).expect(200);
        expectContractResponse('getPurchaseOrder', result);
        expect(result.body.data.status).toBe(status);
      }
    });

    test('conceals missing orders, other tenants, and suspended memberships with the same error', async () => {
      const owner = await registerAndLogin('s5-po-detail-owner');
      const caller = await registerAndLogin('s5-po-detail-caller');
      const org = await seedOrg(owner.user.id);
      await seedOrg(caller.user.id);
      const order = await seedOrder(org);
      const absent = await get(randomUUID(), caller.accessToken).expect(404);
      const foreign = await get(order, caller.accessToken).expect(404);
      await seedOrgMember(org, caller.user.id, 'viewer');
      expectContractResponse('getPurchaseOrder', await get(order, caller.accessToken).expect(200));
      await database.query(
        "UPDATE public.organization_members SET status = 'suspended' WHERE organization_id = $1 AND user_id = $2",
        [org, caller.user.id],
      );
      const suspended = await get(order, caller.accessToken).expect(404);
      for (const response of [absent, foreign, suspended]) {
        expectContractResponse('getPurchaseOrder', response);
        expect(response.body.error).toEqual(absent.body.error);
      }
    });

    test('returns 403 to active members of inactive or non-vendor owning organizations', async () => {
      const caller = await registerAndLogin('s5-po-detail-ineligible');
      const inactiveOrg = await seedOrg(caller.user.id);
      const investorOrg = await seedOrg(caller.user.id, 'investor');
      const inactiveOrder = await seedOrder(inactiveOrg);
      const investorOrder = await seedOrder(investorOrg);
      await database.query("UPDATE public.organizations SET status = 'suspended' WHERE id = $1", [
        inactiveOrg,
      ]);

      for (const id of [inactiveOrder, investorOrder]) {
        const response = await get(id, caller.accessToken).expect(403);
        expectContractResponse('getPurchaseOrder', response);
      }
    });

    test('validates the order ID and uses the existing bearer challenge', async () => {
      const caller = await registerAndLogin('s5-po-detail-auth');
      const order = randomUUID();
      const malformed = await get('not-a-uuid', caller.accessToken).expect(400);
      const missing = await request(detailApp.getHttpServer())
        .get(path(order))
        .expect('WWW-Authenticate', 'Bearer')
        .expect(401);
      const invalid = await get(order, token()).expect('WWW-Authenticate', 'Bearer').expect(401);
      for (const response of [malformed, missing, invalid]) {
        expectContractResponse('getPurchaseOrder', response);
      }
    });

    test('returns the contracted internal error on storage failure', async () => {
      const caller = await registerAndLogin('s5-po-detail-storage');
      const lookup = jest
        .spyOn(detailApp.get(DatabaseService), 'getPurchaseOrder')
        .mockRejectedValueOnce(new Error('hidden storage error'));
      try {
        expectContractResponse(
          'getPurchaseOrder',
          await get(randomUUID(), caller.accessToken).expect(500),
        );
      } finally {
        lookup.mockRestore();
      }
    });

    test('applies the existing access-session rate guard', async () => {
      const order = randomUUID();
      for (let attempt = 0; attempt < accessSessionAttemptsPerSource; attempt++) {
        await request(detailApp.getHttpServer()).get(path(order)).expect(401);
      }
      expectContractResponse(
        'getPurchaseOrder',
        await request(detailApp.getHttpServer()).get(path(order)).expect(429),
      );
    });
  });

  describe('Sprint 5 updatePurchaseOrder', () => {
    let updateApp: INestApplication;
    const path = (id: string) => `/api/v1/purchase-orders/${id}`;
    const patch = (id: string, accessToken: string) =>
      auth(request(updateApp.getHttpServer()).patch(path(id)), accessToken);

    beforeEach(async () => {
      updateApp = await startApi(testDatabaseUrl, 'test');
    });

    afterEach(async () => {
      await updateApp?.close();
    });

    async function fixture(status = 'draft') {
      const owner = await registerAndLogin('s5-po-update-owner');
      const organizationId = await seedOrg(owner.user.id);
      const orderId = await seedOrder(organizationId, status);
      return { owner, organizationId, orderId };
    }

    test('updates approved fields for eligible roles and audits each patch', async () => {
      const { owner, organizationId, orderId } = await fixture();
      const admin = await registerAndLogin('s5-po-update-admin');
      const finance = await registerAndLogin('s5-po-update-finance');
      await seedOrgMember(organizationId, admin.user.id, 'admin');
      await seedOrgMember(organizationId, finance.user.id, 'finance');

      const fields = {
        supplierName: 'Supplier A',
        buyerName: 'Buyer',
        expectedDeliveryDate: null,
        description: null,
      };
      for (const [actor, changes] of [
        [owner, { supplierName: 'Supplier A' }],
        [admin, { buyerName: 'Buyer B' }],
        [finance, { expectedDeliveryDate: '2026-01-01', description: '' }],
      ] as const) {
        Object.assign(fields, changes);
        const requestId = randomUUID();
        const response = await patch(orderId, actor.accessToken)
          .set('X-Request-Id', requestId)
          .send(changes)
          .expect('X-Request-Id', requestId)
          .expect(200);
        expectContractResponse('updatePurchaseOrder', response);
        expect(response.body.meta.requestId).toBe(requestId);
        expect(response.body.data).toEqual({
          ...fields,
          id: orderId,
          organizationId,
          purchaseOrderNumber: orderId,
          issueDate: '2026-01-01',
          orderValue: '9007199254740993.0123',
          currency: 'NGN',
          status: 'draft',
          createdAt: '2026-01-02T03:04:05.123456Z',
        });
        const audit = await database.query(
          'SELECT actor_user_id, action, result FROM public.identity_audit_events WHERE request_id = $1',
          [requestId],
        );
        expect(audit.rows).toEqual([
          { actor_user_id: actor.user.id, action: 'purchase_order.updated', result: 'success' },
        ]);
      }
      const persisted = await database.query(
        `SELECT supplier_name, buyer_name, expected_delivery_date::text, description
         FROM public.purchase_orders WHERE id = $1`,
        [orderId],
      );
      expect(persisted.rows).toEqual([
        {
          supplier_name: 'Supplier A',
          buyer_name: 'Buyer B',
          expected_delivery_date: '2026-01-01',
          description: '',
        },
      ]);
    });

    test('enforces bearer, editor roles and owning tenant without exposing foreign orders', async () => {
      const { owner, organizationId, orderId } = await fixture();
      const caller = await registerAndLogin('s5-po-update-caller');
      const member = await registerAndLogin('s5-po-update-member');
      const viewer = await registerAndLogin('s5-po-update-viewer');
      const inactiveOrg = await seedOrg(owner.user.id);
      const investorOrg = await seedOrg(owner.user.id, 'investor');
      const inactiveOrder = await seedOrder(inactiveOrg);
      const investorOrder = await seedOrder(investorOrg);
      await seedOrgMember(organizationId, member.user.id, 'member');
      await seedOrgMember(organizationId, viewer.user.id, 'viewer');
      const suspended = await registerAndLogin('s5-po-update-suspended');
      await seedOrgMember(organizationId, suspended.user.id, 'finance');
      await database.query(
        "UPDATE public.organization_members SET status = 'suspended' WHERE organization_id = $1 AND user_id = $2",
        [organizationId, suspended.user.id],
      );
      await database.query("UPDATE public.organizations SET status = 'suspended' WHERE id = $1", [
        inactiveOrg,
      ]);

      const body = { supplierName: 'Unauthorized change' };
      const missing = await request(updateApp.getHttpServer())
        .patch(path(orderId))
        .send(body)
        .expect('WWW-Authenticate', 'Bearer')
        .expect(401);
      const invalid = await patch(randomUUID(), token())
        .send(body)
        .expect('WWW-Authenticate', 'Bearer')
        .expect(401);
      for (const response of [missing, invalid])
        expectContractResponse('updatePurchaseOrder', response);

      const requestIds: string[] = [];
      const concealed: unknown[] = [];
      for (const [id, accessToken, status] of [
        [randomUUID(), owner.accessToken, 404],
        [orderId, caller.accessToken, 404],
        [orderId, suspended.accessToken, 404],
        [orderId, member.accessToken, 403],
        [orderId, viewer.accessToken, 403],
        [inactiveOrder, owner.accessToken, 403],
        [investorOrder, owner.accessToken, 403],
      ] as const) {
        const requestId = randomUUID();
        requestIds.push(requestId);
        const response = await patch(id, accessToken)
          .set('X-Request-Id', requestId)
          .send(body)
          .expect(status);
        expectContractResponse('updatePurchaseOrder', response);
        if (status === 404) concealed.push(response.body.error);
      }
      expect(concealed).toEqual([concealed[0], concealed[0], concealed[0]]);
      const stored = await database.query(
        'SELECT supplier_name FROM public.purchase_orders WHERE id = ANY($1)',
        [[orderId, inactiveOrder, investorOrder]],
      );
      expect(stored.rows).toEqual(Array.from({ length: 3 }, () => ({ supplier_name: 'Supplier' })));
      const audits = await database.query(
        'SELECT 1 FROM public.identity_audit_events WHERE request_id = ANY($1)',
        [requestIds],
      );
      expect(audits.rows).toEqual([]);
    });

    test('rejects malformed patches and dates before the stored issue date', async () => {
      const { owner, orderId } = await fixture();
      const attempts = [
        ['invalid-uuid', { description: 'Draft' }, 400],
        [orderId, {}, 400],
        [orderId, [], 400],
        [orderId, { status: 'draft' }, 400],
        [orderId, { orderValue: '1.00' }, 400],
        [orderId, { supplierName: null }, 400],
        [orderId, { buyerName: 12 }, 400],
        [orderId, { description: null }, 400],
        [orderId, { expectedDeliveryDate: null }, 400],
        [orderId, { expectedDeliveryDate: '2026-02-29' }, 400],
        [orderId, { expectedDeliveryDate: '2025-12-31' }, 422],
      ] as const;
      const requestIds: string[] = [];
      for (const [id, payload, status] of attempts) {
        const requestId = randomUUID();
        requestIds.push(requestId);
        const response = await patch(id, owner.accessToken)
          .set('X-Request-Id', requestId)
          .send(payload)
          .expect(status);
        expectContractResponse('updatePurchaseOrder', response);
      }
      const stored = await database.query(
        `SELECT supplier_name, buyer_name, expected_delivery_date, description
         FROM public.purchase_orders WHERE id = $1`,
        [orderId],
      );
      expect(stored.rows).toEqual([
        {
          supplier_name: 'Supplier',
          buyer_name: 'Buyer',
          expected_delivery_date: null,
          description: null,
        },
      ]);
      const audits = await database.query(
        'SELECT 1 FROM public.identity_audit_events WHERE request_id = ANY($1)',
        [requestIds],
      );
      expect(audits.rows).toEqual([]);
    });

    test('rejects every non-draft status', async () => {
      const { owner, organizationId } = await fixture();
      for (const status of [
        'submitted',
        'under_review',
        'approved',
        'rejected',
        'funding',
        'funded',
        'completed',
        'cancelled',
      ]) {
        const id = await seedOrder(organizationId, status);
        const response = await patch(id, owner.accessToken)
          .send({ description: 'New value' })
          .expect(409);
        expectContractResponse('updatePurchaseOrder', response);
      }
      const persisted = await database.query(
        'SELECT id FROM public.purchase_orders WHERE organization_id = $1 AND description IS NOT NULL',
        [organizationId],
      );
      expect(persisted.rows).toEqual([]);
    });

    test('rejects an update waiting behind a committed submission', async () => {
      const { owner, orderId } = await fixture();
      const writer = await database.connect();
      const requestId = randomUUID();
      try {
        await writer.query('BEGIN');
        const { rows } = await writer.query<{ pid: number }>('SELECT pg_backend_pid() AS pid');
        const pid = rows[0]!.pid;
        await writer.query("UPDATE public.purchase_orders SET status = 'submitted' WHERE id = $1", [
          orderId,
        ]);
        let finished = false;
        const pending = patch(orderId, owner.accessToken)
          .set('X-Request-Id', requestId)
          .send({ description: 'Too late' })
          .then((response) => {
            finished = true;
            return response;
          });

        let waitedForOrder = false;
        for (let attempt = 0; attempt < 100 && !finished; attempt++) {
          const blocked = await database.query(
            'SELECT 1 FROM pg_stat_activity WHERE $1 = ANY(pg_blocking_pids(pid))',
            [pid],
          );
          if (blocked.rows.length > 0) {
            waitedForOrder = true;
            break;
          }
          await new Promise((resolve) => setTimeout(resolve, 10));
        }

        await writer.query('COMMIT');
        const response = await pending;
        expect(waitedForOrder).toBe(true);
        expect(response.status).toBe(409);
        expectContractResponse('updatePurchaseOrder', response);
        const stored = await database.query(
          'SELECT status, description FROM public.purchase_orders WHERE id = $1',
          [orderId],
        );
        expect(stored.rows).toEqual([{ status: 'submitted', description: null }]);
        const audit = await database.query(
          'SELECT 1 FROM public.identity_audit_events WHERE request_id = $1',
          [requestId],
        );
        expect(audit.rows).toEqual([]);
      } catch (error) {
        await writer.query('ROLLBACK');
        throw error;
      } finally {
        writer.release();
      }
    });

    test('rolls back an update when the audit insert fails', async () => {
      const { owner, orderId } = await fixture();
      await database.query(
        `ALTER TABLE public.identity_audit_events ADD CONSTRAINT test_purchase_order_update_audit
         CHECK (request_id <> 's5-po-update-audit-rollback') NOT VALID`,
      );
      try {
        const failure = await patch(orderId, owner.accessToken)
          .set('X-Request-Id', 's5-po-update-audit-rollback')
          .send({ description: 'Must roll back' })
          .expect(500);
        expectContractResponse('updatePurchaseOrder', failure);
        const stored = await database.query(
          'SELECT description FROM public.purchase_orders WHERE id = $1',
          [orderId],
        );
        expect(stored.rows).toEqual([{ description: null }]);
      } finally {
        await database.query(
          'ALTER TABLE public.identity_audit_events DROP CONSTRAINT test_purchase_order_update_audit',
        );
      }
    });

    test('applies the existing access-session rate guard', async () => {
      const orderId = randomUUID();
      for (let attempt = 0; attempt < accessSessionAttemptsPerSource; attempt++) {
        await request(updateApp.getHttpServer()).patch(path(orderId)).expect(401);
      }
      const blocked = await request(updateApp.getHttpServer()).patch(path(orderId)).expect(429);
      expectContractResponse('updatePurchaseOrder', blocked);
    });
  });

  describe('Sprint 5 submitPurchaseOrder', () => {
    let submitApp: INestApplication;
    const path = (id: string) => `/api/v1/purchase-orders/${id}/submit`;
    const submit = (id: string, accessToken: string) =>
      auth(request(submitApp.getHttpServer()).post(path(id)), accessToken);

    beforeEach(async () => {
      submitApp = await startApi(testDatabaseUrl, 'test');
    });

    afterEach(async () => {
      await submitApp?.close();
    });

    async function fixture(type = 'vendor') {
      const owner = await registerAndLogin('s5-po-submit-owner');
      const org = await seedOrg(owner.user.id, type);
      return { owner, org, id: await seedOrder(org) };
    }

    const readOrder = (id: string) =>
      database.query('SELECT status, description FROM public.purchase_orders WHERE id = $1', [id]);

    const audits = (ids: string[]) =>
      database.query(
        'SELECT request_id, actor_user_id, result FROM public.identity_audit_events WHERE request_id = ANY($1) AND action = $2',
        [ids, 'purchase_order.submitted'],
      );

    test('submits complete drafts without optional fields or attachments for all allowed roles', async () => {
      const { owner, org, id } = await fixture();
      const admin = await registerAndLogin('s5-po-submit-admin');
      const finance = await registerAndLogin('s5-po-submit-finance');
      await seedOrgMember(org, admin.user.id, 'admin');
      await seedOrgMember(org, finance.user.id, 'finance');

      for (const actor of [owner, admin, finance]) {
        const orderId = actor === owner ? id : await seedOrder(org);
        const requestId = randomUUID();
        const result = await submit(orderId, actor.accessToken)
          .set('X-Request-Id', requestId)
          .expect('X-Request-Id', requestId)
          .expect(202);
        expectContractResponse('submitPurchaseOrder', result);
        expect(result.body.meta.requestId).toBe(requestId);
        expect(result.body.data).toMatchObject({
          id: orderId,
          organizationId: org,
          status: 'submitted',
          expectedDeliveryDate: null,
          description: null,
          orderValue: '9007199254740993.0123',
        });
        expect((await readOrder(orderId)).rows).toEqual([
          { status: 'submitted', description: null },
        ]);
        expect((await audits([requestId])).rows).toEqual([
          { request_id: requestId, actor_user_id: actor.user.id, result: 'success' },
        ]);
        const repeated = await submit(orderId, actor.accessToken).expect(409);
        expectContractResponse('submitPurchaseOrder', repeated);
      }
    });

    test('applies bearer and tenant rules without revealing foreign orders', async () => {
      const { owner, org, id } = await fixture();
      const outsider = await registerAndLogin('s5-po-submit-outsider');
      const viewer = await registerAndLogin('s5-po-submit-viewer');
      const suspended = await registerAndLogin('s5-po-submit-suspended');
      await seedOrgMember(org, viewer.user.id, 'viewer');
      await seedOrgMember(org, suspended.user.id, 'finance');
      await database.query(
        "UPDATE public.organization_members SET status = 'suspended' WHERE organization_id = $1 AND user_id = $2",
        [org, suspended.user.id],
      );
      const inactive = await fixture();
      const investor = await fixture('investor');
      await database.query("UPDATE public.organizations SET status = 'suspended' WHERE id = $1", [
        inactive.org,
      ]);

      expectContractResponse(
        'submitPurchaseOrder',
        await request(submitApp.getHttpServer())
          .post(path(id))
          .expect('WWW-Authenticate', 'Bearer')
          .expect(401),
      );
      expectContractResponse(
        'submitPurchaseOrder',
        await submit(id, token()).expect('WWW-Authenticate', 'Bearer').expect(401),
      );

      const requestIds: string[] = [];
      const concealed: unknown[] = [];
      for (const [orderId, accessToken, status] of [
        [randomUUID(), owner.accessToken, 404],
        [id, outsider.accessToken, 404],
        [id, suspended.accessToken, 404],
        [id, viewer.accessToken, 403],
        [inactive.id, inactive.owner.accessToken, 403],
        [investor.id, investor.owner.accessToken, 403],
      ] as const) {
        const requestId = randomUUID();
        requestIds.push(requestId);
        const response = await submit(orderId, accessToken)
          .set('X-Request-Id', requestId)
          .expect(status);
        expectContractResponse('submitPurchaseOrder', response);
        if (status === 404) concealed.push(response.body.error);
      }
      expect(concealed).toEqual([concealed[0], concealed[0], concealed[0]]);
      expect((await audits(requestIds)).rows).toEqual([]);
      for (const orderId of [id, inactive.id, investor.id]) {
        expect((await readOrder(orderId)).rows).toEqual([{ status: 'draft', description: null }]);
      }
    });

    test('rejects malformed IDs, any payload and drafts with missing required data', async () => {
      const { owner, org, id } = await fixture();
      const requests = [
        submit('invalid-uuid', owner.accessToken),
        submit(id, owner.accessToken).send({}),
        submit(id, owner.accessToken).type('text').send('payload'),
      ];
      for (const invalid of requests) {
        expectContractResponse('submitPurchaseOrder', await invalid.expect(400));
      }

      for (const column of ['purchase_order_number', 'supplier_name', 'buyer_name'] as const) {
        const orderId = await seedOrder(org);
        await database.query(`UPDATE public.purchase_orders SET ${column} = $1 WHERE id = $2`, [
          ' \t ',
          orderId,
        ]);
        const requestId = randomUUID();
        expectContractResponse(
          'submitPurchaseOrder',
          await submit(orderId, owner.accessToken).set('X-Request-Id', requestId).expect(422),
        );
        expect((await audits([requestId])).rows).toEqual([]);
        expect((await readOrder(orderId)).rows).toEqual([{ status: 'draft', description: null }]);
      }
    });

    test('allows one concurrent submission and rejects an update waiting for its commit', async () => {
      const { owner, org, id } = await fixture();
      const finance = await registerAndLogin('s5-po-submit-concurrent');
      await seedOrgMember(org, finance.user.id, 'finance');
      const firstId = randomUUID();
      const secondId = randomUUID();
      const updateId = randomUUID();
      const writer = await database.connect();
      try {
        await writer.query('BEGIN');
        const pid = (await writer.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!
          .pid;
        await writer.query('SELECT id FROM public.purchase_orders WHERE id = $1 FOR UPDATE', [id]);

        const first = submit(id, owner.accessToken)
          .set('X-Request-Id', firstId)
          .then((result) => result);
        let firstWaiting = false;
        for (let attempt = 0; attempt < 75; attempt++) {
          const result = await database.query(
            'SELECT 1 FROM pg_stat_activity WHERE $1 = ANY(pg_blocking_pids(pid))',
            [pid],
          );
          if (result.rows.length > 0) {
            firstWaiting = true;
            break;
          }
          await new Promise((resolve) => setTimeout(resolve, 10));
        }
        const second = submit(id, finance.accessToken)
          .set('X-Request-Id', secondId)
          .then((result) => result);
        // The first request holds the owner's session lock before reaching the order.
        const update = auth(
          request(submitApp.getHttpServer()).patch(`/api/v1/purchase-orders/${id}`),
          owner.accessToken,
        )
          .set('X-Request-Id', updateId)
          .send({ description: 'Too late' })
          .then((result) => result);
        await writer.query('COMMIT');
        const [winner, duplicate, lateUpdate] = await Promise.all([first, second, update]);
        expect(firstWaiting).toBe(true);
        expect(winner.status).toBe(202);
        expect(duplicate.status).toBe(409);
        expect(lateUpdate.status).toBe(409);
        expectContractResponse('submitPurchaseOrder', winner);
        expectContractResponse('submitPurchaseOrder', duplicate);
        expectContractResponse('updatePurchaseOrder', lateUpdate);
        expect((await readOrder(id)).rows).toEqual([{ status: 'submitted', description: null }]);
        expect((await audits([firstId, secondId, updateId])).rows).toEqual([
          { request_id: firstId, actor_user_id: owner.user.id, result: 'success' },
        ]);
      } finally {
        await writer.query('ROLLBACK');
        writer.release();
      }
    });

    test('leaves the draft intact when the success audit fails', async () => {
      const { owner, id } = await fixture();
      const requestId = 's5-po-submit-audit-rollback';
      await database.query(
        `ALTER TABLE public.identity_audit_events ADD CONSTRAINT test_purchase_order_submit_audit
         CHECK (request_id <> 's5-po-submit-audit-rollback') NOT VALID`,
      );
      try {
        expectContractResponse(
          'submitPurchaseOrder',
          await submit(id, owner.accessToken).set('X-Request-Id', requestId).expect(500),
        );
        expect((await readOrder(id)).rows).toEqual([{ status: 'draft', description: null }]);
        expect((await audits([requestId])).rows).toEqual([]);
      } finally {
        await database.query(
          'ALTER TABLE public.identity_audit_events DROP CONSTRAINT test_purchase_order_submit_audit',
        );
      }
      expectContractResponse(
        'submitPurchaseOrder',
        await submit(id, owner.accessToken).expect(202),
      );
    });

    test('applies the existing access-session rate limit', async () => {
      const id = randomUUID();
      for (let attempt = 0; attempt < accessSessionAttemptsPerSource; attempt++) {
        await request(submitApp.getHttpServer()).post(path(id)).expect(401);
      }
      expectContractResponse(
        'submitPurchaseOrder',
        await request(submitApp.getHttpServer()).post(path(id)).expect(429),
      );
    });
  });

  describe('Sprint 5 attachPurchaseOrderDocument', () => {
    let attachmentApp: INestApplication;
    const path = (id: string) => `/api/v1/purchase-orders/${id}/documents`;
    const attach = (id: string, accessToken: string) =>
      auth(request(attachmentApp.getHttpServer()).post(path(id)), accessToken);
    const payload = (documentId: string, documentType = 'purchase_order') => ({
      documentId,
      documentType,
    });

    beforeEach(async () => {
      attachmentApp = await startApi(testDatabaseUrl, 'test');
    });

    afterEach(async () => {
      await attachmentApp?.close();
    });

    async function fixture(type = 'vendor') {
      const owner = await registerAndLogin('s5-po-attach-owner');
      const org = await seedOrg(owner.user.id, type);
      const id = await seedOrder(org);
      const document = await seedDocument(owner.user.id, 'organization', org);
      return { owner, org, id, document };
    }

    const links = (id: string) =>
      database.query(
        'SELECT document_id, document_type FROM public.purchase_order_documents WHERE purchase_order_id = $1 ORDER BY document_id',
        [id],
      );

    const audits = (ids: string[]) =>
      database.query(
        'SELECT request_id, actor_user_id, result FROM public.identity_audit_events WHERE request_id = ANY($1) AND action = $2',
        [ids, 'purchase_order.document_attached'],
      );

    test('links eligible organization and personal documents for the approved roles', async () => {
      const { owner, org, id, document } = await fixture();
      const admin = await registerAndLogin('s5-po-attach-admin');
      const finance = await registerAndLogin('s5-po-attach-finance');
      await seedOrgMember(org, admin.user.id, 'admin');
      await seedOrgMember(org, finance.user.id, 'finance');
      const personal = await seedDocument(admin.user.id, 'user', admin.user.id);
      const supporting = await seedDocument(owner.user.id, 'organization', org);
      const expectedLinks = [];

      for (const [actor, documentId, documentType] of [
        [owner, document, 'purchase_order'],
        [admin, personal, 'contract'],
        [finance, supporting, 'delivery_note'],
      ] as const) {
        const requestId = randomUUID();
        const result = await attach(id, actor.accessToken)
          .set('X-Request-Id', requestId)
          .send(payload(documentId, documentType))
          .expect('X-Request-Id', requestId)
          .expect(201);
        expectContractResponse('attachPurchaseOrderDocument', result);
        expect(result.body.meta.requestId).toBe(requestId);
        expect(result.body.data).toEqual({
          id: documentId,
          documentType,
          fileName: 'invoice.pdf',
          contentType: 'application/pdf',
          status: 'available',
          createdAt: expect.any(String),
        });
        expectedLinks.push({ document_id: documentId, document_type: documentType });
        expect((await audits([requestId])).rows).toEqual([
          { request_id: requestId, actor_user_id: actor.user.id, result: 'success' },
        ]);
      }

      expect((await links(id)).rows).toEqual(
        expectedLinks.sort((left, right) => left.document_id.localeCompare(right.document_id)),
      );
    });

    test('conceals inaccessible orders and documents and enforces role and vendor eligibility', async () => {
      const { owner, org, id, document } = await fixture();
      const outsider = await registerAndLogin('s5-po-attach-outsider');
      const viewer = await registerAndLogin('s5-po-attach-viewer');
      const suspended = await registerAndLogin('s5-po-attach-suspended');
      await seedOrgMember(org, viewer.user.id, 'viewer');
      await seedOrgMember(org, suspended.user.id, 'finance');
      await database.query(
        "UPDATE public.organization_members SET status = 'suspended' WHERE organization_id = $1 AND user_id = $2",
        [org, suspended.user.id],
      );
      const otherOrg = await seedOrg(owner.user.id);
      const foreign = await seedDocument(owner.user.id, 'organization', otherOrg);
      const foreignPersonal = await seedDocument(outsider.user.id, 'user', outsider.user.id);
      const inactive = await fixture();
      const investor = await fixture('investor');
      await database.query("UPDATE public.organizations SET status = 'suspended' WHERE id = $1", [
        inactive.org,
      ]);

      const cases = [
        [randomUUID(), owner.accessToken, document, 404],
        [id, outsider.accessToken, document, 404],
        [id, suspended.accessToken, document, 404],
        [id, viewer.accessToken, document, 403],
        [inactive.id, inactive.owner.accessToken, inactive.document, 403],
        [investor.id, investor.owner.accessToken, investor.document, 403],
        [id, owner.accessToken, randomUUID(), 404],
        [id, owner.accessToken, foreign, 404],
        [id, owner.accessToken, foreignPersonal, 404],
      ] as const;
      const requestIds: string[] = [];
      const concealed: unknown[] = [];
      for (const [orderId, accessToken, docId, status] of cases) {
        const requestId = randomUUID();
        requestIds.push(requestId);
        const result = await attach(orderId, accessToken)
          .set('X-Request-Id', requestId)
          .send(payload(docId))
          .expect(status);
        expectContractResponse('attachPurchaseOrderDocument', result);
        if (status === 404) concealed.push(result.body.error);
      }
      expect(concealed).toEqual(Array.from({ length: 6 }, () => concealed[0]));
      expect((await audits(requestIds)).rows).toEqual([]);
      for (const orderId of [id, inactive.id, investor.id]) {
        expect((await links(orderId)).rows).toEqual([]);
      }
    });

    test('validates bearer and request data and rejects unavailable documents and non-draft orders', async () => {
      const { owner, org, id, document } = await fixture();
      const missing = await request(attachmentApp.getHttpServer())
        .post(path(id))
        .send(payload(document))
        .expect('WWW-Authenticate', 'Bearer')
        .expect(401);
      const invalid = await attach(id, token())
        .send(payload(document))
        .expect('WWW-Authenticate', 'Bearer')
        .expect(401);
      for (const response of [missing, invalid]) {
        expectContractResponse('attachPurchaseOrderDocument', response);
      }
      for (const [order, body] of [
        ['invalid-id', payload(document)],
        [id, {}],
        [id, payload('invalid-id')],
        [id, payload(document, 'constructor')],
        [id, { ...payload(document), unexpected: true }],
      ] as const) {
        expectContractResponse(
          'attachPurchaseOrderDocument',
          await attach(order, owner.accessToken).send(body).expect(400),
        );
      }
      await database.query(
        "UPDATE public.verification_documents SET status = 'scanning' WHERE id = $1",
        [document],
      );
      expectContractResponse(
        'attachPurchaseOrderDocument',
        await attach(id, owner.accessToken).send(payload(document)).expect(422),
      );
      const submitted = await seedOrder(org, 'submitted');
      expectContractResponse(
        'attachPurchaseOrderDocument',
        await attach(submitted, owner.accessToken).send(payload(document)).expect(409),
      );
      expect((await links(id)).rows).toEqual([]);
      expect((await links(submitted)).rows).toEqual([]);
    });

    test('writes one link and audit event when authorized requests race for the same document', async () => {
      const { owner, org, id, document } = await fixture();
      const finance = await registerAndLogin('s5-po-attach-race');
      await seedOrgMember(org, finance.user.id, 'finance');
      const firstId = randomUUID();
      const secondId = randomUUID();
      const result = await Promise.all([
        attach(id, owner.accessToken).set('X-Request-Id', firstId).send(payload(document)),
        attach(id, finance.accessToken).set('X-Request-Id', secondId).send(payload(document)),
      ]);
      expect(result.map(({ status }) => status).sort()).toEqual([201, 409]);
      for (const response of result)
        expectContractResponse('attachPurchaseOrderDocument', response);
      expect((await links(id)).rows).toEqual([
        { document_id: document, document_type: 'purchase_order' },
      ]);
      const [requestId, actor] =
        result[0]?.status === 201 ? ([firstId, owner] as const) : ([secondId, finance] as const);
      expect((await audits([firstId, secondId])).rows).toEqual([
        { request_id: requestId, actor_user_id: actor.user.id, result: 'success' },
      ]);
    });

    test('rejects an attachment that waits behind a committed submission', async () => {
      const { owner, id, document } = await fixture();
      const writer = await database.connect();
      const requestId = randomUUID();
      try {
        await writer.query('BEGIN');
        const pid = (await writer.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!
          .pid;
        await writer.query("UPDATE public.purchase_orders SET status = 'submitted' WHERE id = $1", [
          id,
        ]);
        const pending = attach(id, owner.accessToken)
          .set('X-Request-Id', requestId)
          .send(payload(document))
          .then((response) => response);
        let waited = false;
        for (let attempt = 0; attempt < 75; attempt++) {
          const result = await database.query(
            'SELECT 1 FROM pg_stat_activity WHERE $1 = ANY(pg_blocking_pids(pid))',
            [pid],
          );
          if (result.rows.length > 0) {
            waited = true;
            break;
          }
          await new Promise((resolve) => setTimeout(resolve, 10));
        }

        await writer.query('COMMIT');
        const result = await pending;
        expect(waited).toBe(true);
        expect(result.status).toBe(409);
        expectContractResponse('attachPurchaseOrderDocument', result);
        expect((await links(id)).rows).toEqual([]);
        expect((await audits([requestId])).rows).toEqual([]);
      } finally {
        await writer.query('ROLLBACK');
        writer.release();
      }
    });

    test('rolls back the link if the audit insert fails', async () => {
      const { owner, id, document } = await fixture();
      const requestId = 's5-po-attach-audit-rollback';
      await database.query(
        `ALTER TABLE public.identity_audit_events ADD CONSTRAINT test_purchase_order_attach_audit
         CHECK (request_id <> 's5-po-attach-audit-rollback') NOT VALID`,
      );
      try {
        const failure = await attach(id, owner.accessToken)
          .set('X-Request-Id', requestId)
          .send(payload(document))
          .expect(500);
        expectContractResponse('attachPurchaseOrderDocument', failure);
        expect((await links(id)).rows).toEqual([]);
        expect((await audits([requestId])).rows).toEqual([]);
      } finally {
        await database.query(
          'ALTER TABLE public.identity_audit_events DROP CONSTRAINT test_purchase_order_attach_audit',
        );
      }
      expectContractResponse(
        'attachPurchaseOrderDocument',
        await attach(id, owner.accessToken).send(payload(document)).expect(201),
      );
    });

    test('applies the existing access-session rate guard', async () => {
      const id = randomUUID();
      for (let attempt = 0; attempt < accessSessionAttemptsPerSource; attempt++) {
        await request(attachmentApp.getHttpServer()).post(path(id)).expect(401);
      }
      expectContractResponse(
        'attachPurchaseOrderDocument',
        await request(attachmentApp.getHttpServer()).post(path(id)).expect(429),
      );
    });
  });

  describe('Sprint 5 createFinancingApplication', () => {
    const path = '/api/v1/financing-applications';
    const operation = 'createFinancingApplication';
    let intakeApp: INestApplication;

    beforeEach(async () => {
      intakeApp = await startApi(testDatabaseUrl, 'test');
    });

    afterEach(async () => {
      await intakeApp?.close();
    });

    const post = (accessToken?: string) => {
      const call = request(intakeApp.getHttpServer()).post(path);
      return accessToken === undefined ? call : auth(call, accessToken);
    };

    async function fixture() {
      const owner = await registerAndLogin('s5-financing-owner');
      const organizationId = await seedOrg(owner.user.id);
      const sourceResourceId = await seedInvoice(organizationId, { status: 'submitted' });
      const payload = {
        organizationId,
        sourceResourceId,
        productType: 'invoice_discounting',
        requestedAmount: '1000',
        currency: 'USD',
        purpose: 'Working capital',
      };
      return { owner, payload };
    }

    const stored = (id: string) =>
      database.query('SELECT * FROM public.financing_applications WHERE source_resource_id = $1', [
        id,
      ]);
    const audits = (requestIds: string[]) =>
      database.query(
        'SELECT request_id, actor_user_id, result FROM public.identity_audit_events WHERE request_id = ANY($1) AND action = $2',
        [requestIds, 'financing_application.created'],
      );

    test('creates drafts for both enabled products and all three approved roles at exact caps', async () => {
      const { owner, payload } = await fixture();
      const admin = await registerAndLogin('s5-financing-admin');
      const finance = await registerAndLogin('s5-financing-finance');
      await seedOrgMember(payload.organizationId, admin.user.id, 'admin');
      await seedOrgMember(payload.organizationId, finance.user.id, 'finance');
      const order = await seedOrder(payload.organizationId, 'submitted');
      const otherInvoice = await seedInvoice(payload.organizationId, { status: 'submitted' });
      const metadata = { notes: ['supporting details', { value: 'a\u0000b' }] };
      const purpose = '🚚'.repeat(2000);
      for (const [actor, intake] of [
        [owner, payload],
        [
          admin,
          {
            ...payload,
            sourceResourceId: order,
            productType: 'purchase_order_financing',
            currency: 'NGN',
            requestedAmount: '9007199254740993.0123',
            purpose,
            tenorDays: 3650,
            metadata,
          },
        ],
        [finance, { ...payload, sourceResourceId: otherInvoice }],
      ] as const) {
        const requestId = randomUUID();
        const response = await post(actor.accessToken)
          .set('X-Request-Id', requestId)
          .send(intake)
          .expect('X-Request-Id', requestId)
          .expect(201);
        expectContractResponse(operation, response);
        expect(response.body.meta.requestId).toBe(requestId);
        expect(response.body.data).toMatchObject({
          organizationId: intake.organizationId,
          sourceResourceId: intake.sourceResourceId,
          productType: intake.productType,
          requestedAmount: intake.requestedAmount,
          currency: intake.currency,
          tenorDays: 'tenorDays' in intake ? intake.tenorDays : null,
          status: 'draft',
        });
        expect((await stored(intake.sourceResourceId)).rows).toEqual([
          expect.objectContaining({
            id: response.body.data.id,
            organization_id: intake.organizationId,
            product_type: intake.productType,
            purpose: intake.purpose,
            metadata: 'metadata' in intake ? metadata : null,
            status: 'draft',
          }),
        ]);
        expect((await audits([requestId])).rows).toEqual([
          { request_id: requestId, actor_user_id: actor.user.id, result: 'success' },
        ]);
      }
    });

    test('validates the request shape and bearer credentials', async () => {
      const { owner, payload } = await fixture();
      for (const credential of [undefined, token(), 'invalid']) {
        expectContractResponse(
          operation,
          await post(credential).send(payload).expect('WWW-Authenticate', 'Bearer').expect(401),
        );
      }
      for (const patch of [
        { unexpected: true },
        { organizationId: 'invalid' },
        { productType: 'another_product' },
        { productType: 'constructor' },
        { sourceResourceId: null },
        { requestedAmount: 1000 },
        { requestedAmount: '1.00001' },
        { requestedAmount: '-1' },
        { currency: 'usd' },
        { purpose: undefined },
        { purpose: '🚚'.repeat(2001) },
        { tenorDays: 0 },
        { tenorDays: 1.5 },
        { tenorDays: 3651 },
        { metadata: [] },
        { metadata: null },
      ]) {
        expectContractResponse(
          operation,
          await post(owner.accessToken)
            .send({ ...payload, ...patch })
            .expect(400),
        );
      }
      expectContractResponse(
        operation,
        await post(owner.accessToken).type('text').send('text').expect(400),
      );
      expect((await stored(payload.sourceResourceId)).rows).toEqual([]);
    });

    test('enforces the vendor membership and conceals inaccessible organizations and sources', async () => {
      const { owner, payload } = await fixture();
      const outsider = await registerAndLogin('s5-financing-outsider');
      const viewer = await registerAndLogin('s5-financing-viewer');
      const suspended = await registerAndLogin('s5-financing-suspended');
      const investor = await seedOrg(owner.user.id, 'investor');
      const inactive = await seedOrg(owner.user.id);
      const foreign = await seedOrg(outsider.user.id);
      const foreignInvoice = await seedInvoice(foreign, { status: 'submitted' });
      await seedOrgMember(payload.organizationId, viewer.user.id, 'viewer');
      await seedOrgMember(payload.organizationId, suspended.user.id, 'finance');
      await database.query(
        "UPDATE public.organization_members SET status = 'suspended' WHERE organization_id = $1 AND user_id = $2",
        [payload.organizationId, suspended.user.id],
      );
      await database.query("UPDATE public.organizations SET status = 'suspended' WHERE id = $1", [
        inactive,
      ]);
      for (const [actor, patch] of [
        [viewer, {}],
        [owner, { organizationId: investor }],
        [owner, { organizationId: inactive }],
      ] as const) {
        expectContractResponse(
          operation,
          await post(actor.accessToken)
            .send({ ...payload, ...patch })
            .expect(403),
        );
      }

      const requestId = randomUUID();
      const errors = [];
      for (const [actor, patch] of [
        [outsider, {}],
        [suspended, {}],
        [owner, { organizationId: randomUUID() }],
        [owner, { sourceResourceId: randomUUID() }],
        [owner, { sourceResourceId: foreignInvoice }],
        [
          owner,
          { sourceResourceId: payload.sourceResourceId, productType: 'purchase_order_financing' },
        ],
      ] as const) {
        const response = await post(actor.accessToken)
          .set('X-Request-Id', requestId)
          .send({ ...payload, ...patch })
          .expect(404);
        expectContractResponse(operation, response);
        errors.push(response.body);
      }
      expect(new Set(errors.map((body) => JSON.stringify(body))).size).toBe(1);
      expect((await audits([requestId])).rows).toEqual([]);
      expect((await stored(payload.sourceResourceId)).rows).toEqual([]);
      expect((await stored(foreignInvoice)).rows).toEqual([]);
    });

    test('rejects disabled products, invalid sources, and amounts outside the exact cap', async () => {
      const { owner, payload } = await fixture();
      const draftInvoice = await seedInvoice(payload.organizationId);
      const draftOrder = await seedOrder(payload.organizationId);
      const submittedOrder = await seedOrder(payload.organizationId, 'submitted');
      for (const patch of [
        { productType: 'invoice_factoring' },
        { productType: 'rent_financing' },
        { productType: 'salary_financing' },
        { sourceResourceId: undefined },
        { sourceResourceId: draftInvoice },
        { requestedAmount: '0.0000' },
        { requestedAmount: '1000.0001' },
        { currency: 'NGN' },
        { productType: 'purchase_order_financing', sourceResourceId: draftOrder, currency: 'NGN' },
        {
          productType: 'purchase_order_financing',
          sourceResourceId: submittedOrder,
          currency: 'NGN',
          requestedAmount: '9007199254740993.0124',
        },
      ]) {
        expectContractResponse(
          operation,
          await post(owner.accessToken)
            .send({ ...payload, ...patch })
            .expect(422),
        );
      }
      for (const sourceId of [payload.sourceResourceId, draftInvoice, draftOrder, submittedOrder]) {
        expect((await stored(sourceId)).rows).toEqual([]);
      }
    });

    test('creates one draft across concurrent members and permits a new draft after each terminal state', async () => {
      const { owner, payload } = await fixture();
      const finance = await registerAndLogin('s5-financing-concurrent');
      await seedOrgMember(payload.organizationId, finance.user.id, 'finance');

      const [ownerRequestId, financeRequestId] = [randomUUID(), randomUUID()] as const;
      const responses = await Promise.all([
        post(owner.accessToken).set('X-Request-Id', ownerRequestId).send(payload),
        post(finance.accessToken).set('X-Request-Id', financeRequestId).send(payload),
      ]);
      expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
      for (const response of responses) expectContractResponse(operation, response);

      const created = responses.find((response) => response.status === 201)!;
      expect((await stored(payload.sourceResourceId)).rowCount).toBe(1);
      expect((await audits([ownerRequestId, financeRequestId])).rows).toEqual([
        {
          request_id: created.body.meta.requestId,
          actor_user_id: expect.any(String),
          result: 'success',
        },
      ]);

      const existingId = created.body.data.id;
      await database.query(
        "UPDATE public.financing_applications SET status = 'under_review' WHERE id = $1",
        [existingId],
      );
      expectContractResponse(operation, await post(owner.accessToken).send(payload).expect(409));

      let latestId = existingId;
      for (const state of ['rejected', 'withdrawn', 'completed', 'defaulted']) {
        await database.query('UPDATE public.financing_applications SET status = $1 WHERE id = $2', [
          state,
          latestId,
        ]);
        const response = await post(owner.accessToken).send(payload).expect(201);
        expectContractResponse(operation, response);
        latestId = response.body.data.id;
      }
      expect((await stored(payload.sourceResourceId)).rows.map((row) => row.status).sort()).toEqual(
        ['completed', 'defaulted', 'draft', 'rejected', 'withdrawn'],
      );
    });

    test('rolls back the application when the correlated audit insert fails', async () => {
      const { owner, payload } = await fixture();
      const requestId = 's5-financing-audit-rollback';
      await database.query(
        `ALTER TABLE public.identity_audit_events ADD CONSTRAINT test_financing_intake_audit
         CHECK (request_id <> 's5-financing-audit-rollback') NOT VALID`,
      );
      try {
        const response = await post(owner.accessToken)
          .set('X-Request-Id', requestId)
          .send(payload)
          .expect(500);
        expectContractResponse(operation, response);
        expect((await stored(payload.sourceResourceId)).rows).toEqual([]);
        expect((await audits([requestId])).rows).toEqual([]);
      } finally {
        await database.query(
          'ALTER TABLE public.identity_audit_events DROP CONSTRAINT test_financing_intake_audit',
        );
      }
      expectContractResponse(operation, await post(owner.accessToken).send(payload).expect(201));
    });

    test('applies the existing access-session rate limit', async () => {
      for (let attempt = 0; attempt < accessSessionAttemptsPerSource; attempt++) {
        await post().expect(401);
      }
      expectContractResponse(operation, await post().expect(429));
    });
  });

  async function seedApplication(
    organizationId: string,
    status = 'draft',
    createdAt = '2026-01-02T03:04:05.123456Z',
    id: string = randomUUID(),
  ) {
    await database.query(
      `INSERT INTO public.financing_applications
        (id, organization_id, product_type, source_resource_id, requested_amount, currency,
         purpose, metadata, tenor_days, status, created_at, updated_at)
       VALUES ($1, $2, 'purchase_order_financing', gen_random_uuid(), 9007199254740993.0123, 'NGN',
               '"Private purpose"'::json, '{"private":true}'::json, 30, $3, $4, $4)`,
      [id, organizationId, status, createdAt],
    );
    return id;
  }

  describe('Sprint 5 listFinancingApplications', () => {
    const path = '/api/v1/financing-applications';
    const operation = 'listFinancingApplications';
    let listingApp: INestApplication;

    beforeEach(async () => {
      listingApp = await startApi(testDatabaseUrl, 'test');
    });

    afterEach(async () => {
      await listingApp?.close();
    });

    const list = (accessToken?: string) => {
      const call = request(listingApp.getHttpServer()).get(path);
      return accessToken === undefined ? call : auth(call, accessToken);
    };

    test('lists approved vendor roles across organizations and excludes all other tenants', async () => {
      const caller = await registerAndLogin('s5-financing-list-caller');
      const other = await registerAndLogin('s5-financing-list-other');
      const ids = [];
      for (const role of ['owner', 'admin', 'finance', 'member', 'viewer']) {
        const organizationId = await seedOrg(role === 'owner' ? caller.user.id : other.user.id);
        if (role !== 'owner') await seedOrgMember(organizationId, caller.user.id, role);
        ids.push(await seedApplication(organizationId));
      }

      const foreign = await seedOrg(other.user.id);
      const suspendedMembership = await seedOrg(other.user.id);
      const inactive = await seedOrg(caller.user.id);
      const investor = await seedOrg(caller.user.id, 'investor');
      await seedOrgMember(suspendedMembership, caller.user.id, 'member');
      await database.query(
        "UPDATE public.organization_members SET status = 'suspended' WHERE organization_id = $1 AND user_id = $2",
        [suspendedMembership, caller.user.id],
      );
      await database.query("UPDATE public.organizations SET status = 'suspended' WHERE id = $1", [
        inactive,
      ]);
      for (const organizationId of [foreign, suspendedMembership, inactive, investor]) {
        await seedApplication(organizationId);
      }

      const requestId = randomUUID();
      const response = await list(caller.accessToken)
        .set('X-Request-Id', requestId)
        .expect('X-Request-Id', requestId)
        .expect(200);
      expectContractResponse(operation, response);
      expect(response.body.meta.requestId).toBe(requestId);
      expect(
        response.body.data.applications.map((application: { id: string }) => application.id),
      ).toEqual(ids.sort().reverse());
      for (const application of response.body.data.applications) {
        expect(application).toMatchObject({
          productType: 'purchase_order_financing',
          status: 'draft',
          requestedAmount: '9007199254740993.0123',
          currency: 'NGN',
          tenorDays: 30,
        });
        expect(application).not.toHaveProperty('purpose');
        expect(application).not.toHaveProperty('metadata');
      }
      expect(response.body.data.page).toEqual({ hasMore: false, nextCursor: null });

      const empty = await list(caller.accessToken)
        .query({ status: 'more_information_required' })
        .expect(200);
      expectContractResponse(operation, empty);
      expect(empty.body.data).toEqual({
        applications: [],
        page: { hasMore: false, nextCursor: null },
      });
    });

    test('requires a bearer session and at least one eligible vendor membership', async () => {
      const caller = await registerAndLogin('s5-financing-list-no-access');
      await seedOrg(caller.user.id, 'investor');
      for (const credential of [undefined, token(), 'invalid']) {
        expectContractResponse(
          operation,
          await list(credential).expect('WWW-Authenticate', 'Bearer').expect(401),
        );
      }
      expectContractResponse(operation, await list(caller.accessToken).expect(403));
    });

    test('paginates by full timestamp and UUID while restricting the cursor to the caller and filter', async () => {
      const caller = await registerAndLogin('s5-financing-list-pages');
      const other = await registerAndLogin('s5-financing-list-pages-other');
      const retainedOrg = await seedOrg(caller.user.id);
      const revokedOrg = await seedOrg(other.user.id);
      await seedOrgMember(revokedOrg, caller.user.id, 'member');
      const timestamp = '2026-01-02T03:04:05.123456Z';
      const idPrefix = randomUUID().slice(0, -1);
      const newest = await seedApplication(
        retainedOrg,
        'draft',
        '2026-01-02T03:04:05.123457Z',
        `${idPrefix}1`,
      );
      const tiedHigh = await seedApplication(revokedOrg, 'draft', timestamp, `${idPrefix}3`);
      const tiedLow = await seedApplication(retainedOrg, 'draft', timestamp, `${idPrefix}2`);
      await seedApplication(retainedOrg, 'funded', '2026-01-03T00:00:00Z');

      const first = await list(caller.accessToken).query({ limit: 1, status: 'draft' }).expect(200);
      expectContractResponse(operation, first);
      expect(
        first.body.data.applications.map((application: { id: string }) => application.id),
      ).toEqual([newest]);
      expect(first.body.data.page.hasMore).toBe(true);
      const cursor = first.body.data.page.nextCursor;
      expect(typeof cursor).toBe('string');

      const second = await list(caller.accessToken)
        .query({ cursor, limit: 1, status: 'draft' })
        .expect(200);
      expectContractResponse(operation, second);
      expect(
        second.body.data.applications.map((application: { id: string }) => application.id),
      ).toEqual([tiedHigh]);
      const tail = await list(caller.accessToken)
        .query({
          cursor: second.body.data.page.nextCursor,
          limit: 1,
          status: 'draft',
        })
        .expect(200);
      expectContractResponse(operation, tail);
      expect(
        tail.body.data.applications.map((application: { id: string }) => application.id),
      ).toEqual([tiedLow]);
      expect(tail.body.data.page).toEqual({ hasMore: false, nextCursor: null });

      const invalidCursors = [
        await list(other.accessToken).query({ cursor, status: 'draft' }).expect(400),
        await list(caller.accessToken).query({ cursor, status: 'funded' }).expect(400),
        await list(caller.accessToken)
          .query({
            cursor: cursor.replace(/.$/, cursor.endsWith('A') ? 'B' : 'A'),
            status: 'draft',
          })
          .expect(400),
      ];
      for (const response of invalidCursors) expectContractResponse(operation, response);

      await database.query(
        "UPDATE public.organization_members SET status = 'suspended' WHERE organization_id = $1 AND user_id = $2",
        [revokedOrg, caller.user.id],
      );
      const continued = await list(caller.accessToken)
        .query({ cursor, status: 'draft' })
        .expect(200);
      expectContractResponse(operation, continued);
      expect(
        continued.body.data.applications.map((application: { id: string }) => application.id),
      ).toEqual([tiedLow]);
    });

    test('bounds page sizes and rejects unsupported query input', async () => {
      const caller = await registerAndLogin('s5-financing-list-limits');
      const org = await seedOrg(caller.user.id);
      await database.query(
        `INSERT INTO public.financing_applications
          (id, organization_id, product_type, source_resource_id, requested_amount, currency,
           purpose, status, created_at, updated_at)
         SELECT gen_random_uuid(), $1, 'invoice_discounting', gen_random_uuid(), 1, 'NGN',
                '"Purpose"'::json, 'draft', now(), now()
         FROM generate_series(1, 101)`,
        [org],
      );
      const standard = await list(caller.accessToken).expect(200);
      const maximum = await list(caller.accessToken).query({ limit: 100 }).expect(200);
      expectContractResponse(operation, standard);
      expectContractResponse(operation, maximum);
      expect(standard.body.data.applications).toHaveLength(20);
      expect(maximum.body.data.applications).toHaveLength(100);
      expect(maximum.body.data.page.hasMore).toBe(true);

      for (const query of [
        'limit=0',
        'limit=101',
        'limit=1.5',
        'limit=1&limit=2',
        'status=Draft',
        'status=constructor',
        'status=draft&status=funded',
        'cursor=',
        'cursor=invalid',
        'cursor=a&cursor=b',
        'organizationId=anything',
      ]) {
        expectContractResponse(operation, await list(caller.accessToken).query(query).expect(400));
      }
    });

    test('returns the documented envelope for storage failures', async () => {
      const caller = await registerAndLogin('s5-financing-list-storage');
      const failure = jest
        .spyOn(listingApp.get(DatabaseService), 'listFinancingApplications')
        .mockRejectedValueOnce(new Error('hidden storage error'));
      try {
        expectContractResponse(operation, await list(caller.accessToken).expect(500));
      } finally {
        failure.mockRestore();
      }
    });

    test('applies the existing access-session rate limit', async () => {
      for (let attempt = 0; attempt < accessSessionAttemptsPerSource; attempt++) {
        await list().expect(401);
      }
      expectContractResponse(operation, await list().expect(429));
    });
  });

  describe('Sprint 6 getFinancingApplication', () => {
    const operation = 'getFinancingApplication';
    let detailApp: INestApplication;

    beforeEach(async () => {
      detailApp = await startApi(testDatabaseUrl, 'test');
    });

    afterEach(async () => {
      await detailApp?.close();
    });

    const get = (id: string, accessToken?: string) => {
      const call = request(detailApp.getHttpServer()).get(`/api/v1/financing-applications/${id}`);
      return accessToken === undefined ? call : auth(call, accessToken);
    };

    test('returns the current contracted details for all five read roles', async () => {
      const owner = await registerAndLogin('s6-financing-detail-owner');
      const org = await seedOrg(owner.user.id);
      const id = await seedApplication(org);
      const { rows } = await database.query(
        'SELECT source_resource_id FROM public.financing_applications WHERE id = $1',
        [id],
      );

      for (const [role, status] of [
        ['owner', 'draft'],
        ['admin', 'submitted'],
        ['finance', 'approved'],
        ['member', 'funded'],
        ['viewer', 'completed'],
      ] as const) {
        const actor =
          role === 'owner' ? owner : await registerAndLogin('s6-financing-detail-reader');
        if (role !== 'owner') await seedOrgMember(org, actor.user.id, role);
        await database.query(
          "UPDATE public.financing_applications SET status = $1, updated_at = '2026-01-03T00:00:00Z' WHERE id = $2",
          [status, id],
        );
        const requestId = randomUUID();
        const response = await get(id, actor.accessToken)
          .set('X-Request-Id', requestId)
          .expect('X-Request-Id', requestId)
          .expect(200);
        expectContractResponse(operation, response);
        expect(response.body).toEqual({
          success: true,
          data: {
            id,
            organizationId: org,
            productType: 'purchase_order_financing',
            sourceResourceId: rows[0].source_resource_id,
            requestedAmount: '9007199254740993.0123',
            currency: 'NGN',
            tenorDays: 30,
            status,
            createdAt: '2026-01-02T03:04:05.123456Z',
            updatedAt: '2026-01-03T00:00:00.000Z',
          },
          meta: { requestId },
        });
      }
    });

    test('validates UUIDs and rejects missing, invalid or revoked bearer sessions', async () => {
      const owner = await registerAndLogin('s6-financing-detail-auth');
      const org = await seedOrg(owner.user.id);
      const id = await seedApplication(org);
      expectContractResponse(operation, await get('invalid', owner.accessToken).expect(400));
      for (const credential of [undefined, 'invalid', token()]) {
        expectContractResponse(
          operation,
          await get(id, credential).expect('WWW-Authenticate', 'Bearer').expect(401),
        );
      }
      await database.query(
        'UPDATE public.identity_sessions SET revoked_at = now() WHERE user_id = $1',
        [owner.user.id],
      );
      expectContractResponse(
        operation,
        await get(id, owner.accessToken).expect('WWW-Authenticate', 'Bearer').expect(401),
      );
    });

    test('conceals unknown and foreign applications and rechecks membership on every read', async () => {
      const owner = await registerAndLogin('s6-financing-detail-tenant');
      const reader = await registerAndLogin('s6-financing-detail-reader');
      const outsider = await registerAndLogin('s6-financing-detail-outsider');
      const org = await seedOrg(owner.user.id);
      const foreignOrg = await seedOrg(outsider.user.id);
      await seedOrgMember(org, reader.user.id, 'viewer');
      const id = await seedApplication(org);
      const foreignId = await seedApplication(foreignOrg);
      expectContractResponse(operation, await get(id, reader.accessToken).expect(200));
      await database.query(
        "UPDATE public.organization_members SET status = 'suspended' WHERE organization_id = $1 AND user_id = $2",
        [org, reader.user.id],
      );

      const requestId = randomUUID();
      const errors = [];
      for (const [applicationId, credential] of [
        [randomUUID(), reader.accessToken],
        [foreignId, owner.accessToken],
        [id, outsider.accessToken],
        [id, reader.accessToken],
      ] as const) {
        const response = await get(applicationId, credential)
          .set('X-Request-Id', requestId)
          .expect(404);
        expectContractResponse(operation, response);
        errors.push(JSON.stringify(response.body));
      }
      expect(new Set(errors).size).toBe(1);
    });

    test('forbids active members of ineligible organizations and blocked accounts', async () => {
      const owner = await registerAndLogin('s6-financing-detail-forbidden');
      const vendor = await seedOrg(owner.user.id);
      const investor = await seedOrg(owner.user.id, 'investor');
      const inactive = await seedOrg(owner.user.id);
      const accessibleId = await seedApplication(vendor);
      const investorId = await seedApplication(investor);
      const inactiveId = await seedApplication(inactive);
      await database.query("UPDATE public.organizations SET status = 'suspended' WHERE id = $1", [
        inactive,
      ]);
      for (const id of [investorId, inactiveId]) {
        expectContractResponse(operation, await get(id, owner.accessToken).expect(403));
      }

      await database.query("UPDATE public.identity_users SET status = 'suspended' WHERE id = $1", [
        owner.user.id,
      ]);
      expectContractResponse(operation, await get(accessibleId, owner.accessToken).expect(403));
    });

    test('uses the existing error envelope for storage failure', async () => {
      const caller = await registerAndLogin('s6-financing-detail-storage');
      const failure = jest
        .spyOn(detailApp.get(DatabaseService), 'getFinancingApplication')
        .mockRejectedValueOnce(new Error('hidden storage error'));
      try {
        expectContractResponse(operation, await get(randomUUID(), caller.accessToken).expect(500));
      } finally {
        failure.mockRestore();
      }
    });

    test('uses the existing access-session rate limit', async () => {
      const id = randomUUID();
      for (let attempt = 0; attempt < accessSessionAttemptsPerSource; attempt++) {
        await get(id).expect(401);
      }
      expectContractResponse(operation, await get(id).expect(429));
    });
  });

  describe('Sprint 6 submitFinancingApplication', () => {
    const path = '/api/v1/financing-applications';
    const operation = 'submitFinancingApplication';
    let submitApp: INestApplication;

    beforeEach(async () => {
      submitApp = await startApi(testDatabaseUrl, 'test');
    });

    afterEach(async () => {
      await submitApp?.close();
    });

    const submit = (id: string, accessToken?: string) => {
      const call = request(submitApp.getHttpServer()).post(`${path}/${id}/submit`);
      return accessToken === undefined ? call : auth(call, accessToken);
    };

    async function draft(
      organizationId: string,
      accessToken: string,
      productType: 'invoice_discounting' | 'purchase_order_financing' = 'invoice_discounting',
    ) {
      const invoice = productType === 'invoice_discounting';
      const sourceResourceId = invoice
        ? await seedInvoice(organizationId, { status: 'submitted' })
        : await seedOrder(organizationId, 'submitted');
      const requestedAmount = invoice ? '1000.0000' : '9007199254740993.0123';
      const response = await auth(request(submitApp.getHttpServer()).post(path), accessToken)
        .send({
          organizationId,
          productType,
          sourceResourceId,
          requestedAmount,
          currency: invoice ? 'USD' : 'NGN',
          purpose: 'Working capital',
        })
        .expect(201);
      return {
        id: response.body.data.id as string,
        sourceResourceId,
        requestedAmount,
        productType,
      };
    }

    async function fixture() {
      const owner = await registerAndLogin('s6-financing-submit-owner');
      const org = await seedOrg(owner.user.id);
      return { owner, org };
    }

    const audits = (ids: string[]) =>
      database.query(
        'SELECT request_id, actor_user_id, result, occurred_at FROM public.identity_audit_events WHERE request_id = ANY($1) AND action = $2',
        [ids, 'financing_application.submitted'],
      );
    const stored = (id: string) =>
      database.query('SELECT status, updated_at FROM public.financing_applications WHERE id = $1', [
        id,
      ]);

    test('submits both products at their exact caps for all three submitter roles', async () => {
      const { owner, org } = await fixture();
      const admin = await registerAndLogin('s6-financing-submit-admin');
      const finance = await registerAndLogin('s6-financing-submit-finance');
      await seedOrgMember(org, admin.user.id, 'admin');
      await seedOrgMember(org, finance.user.id, 'finance');
      for (const [actor, product] of [
        [owner, 'invoice_discounting'],
        [admin, 'purchase_order_financing'],
        [finance, 'invoice_discounting'],
      ] as const) {
        const application = await draft(org, owner.accessToken, product);
        const requestId = randomUUID();
        const response = await submit(application.id, actor.accessToken)
          .set('X-Request-Id', requestId)
          .expect('X-Request-Id', requestId)
          .expect(202);
        expectContractResponse(operation, response);
        expect(response.body.meta.requestId).toBe(requestId);
        expect(response.body.data).toMatchObject({
          ...application,
          organizationId: org,
          status: 'submitted',
          tenorDays: null,
        });
        const { rows } = await stored(application.id);
        expect(rows).toEqual([
          { status: 'submitted', updated_at: new Date(response.body.data.updatedAt) },
        ]);
        expect((await audits([requestId])).rows).toEqual([
          {
            request_id: requestId,
            actor_user_id: actor.user.id,
            result: 'success',
            occurred_at: rows[0].updated_at,
          },
        ]);
      }
    });

    test('requires an empty request, UUID, and a valid bearer session', async () => {
      const { owner, org } = await fixture();
      const { id } = await draft(org, owner.accessToken);
      for (const credential of [undefined, 'invalid', token()]) {
        expectContractResponse(
          operation,
          await submit(id, credential).expect('WWW-Authenticate', 'Bearer').expect(401),
        );
      }
      expectContractResponse(operation, await submit('invalid', owner.accessToken).expect(400));
      expectContractResponse(operation, await submit(id, owner.accessToken).send({}).expect(400));
      expect((await stored(id)).rows[0].status).toBe('draft');
    });

    test('enforces submitter roles and conceals unknown and inaccessible applications', async () => {
      const { owner, org } = await fixture();
      const member = await registerAndLogin('s6-financing-submit-member');
      const viewer = await registerAndLogin('s6-financing-submit-viewer');
      const suspended = await registerAndLogin('s6-financing-submit-suspended');
      const outsider = await registerAndLogin('s6-financing-submit-outsider');
      await seedOrgMember(org, member.user.id, 'member');
      await seedOrgMember(org, viewer.user.id, 'viewer');
      await seedOrgMember(org, suspended.user.id, 'finance');
      await database.query(
        "UPDATE public.organization_members SET status = 'suspended' WHERE organization_id = $1 AND user_id = $2",
        [org, suspended.user.id],
      );
      const { id } = await draft(org, owner.accessToken);
      const inactive = await seedOrg(owner.user.id);
      const investor = await seedOrg(owner.user.id, 'investor');
      const inactiveId = await seedApplication(inactive);
      const investorId = await seedApplication(investor);
      await database.query("UPDATE public.organizations SET status = 'suspended' WHERE id = $1", [
        inactive,
      ]);

      for (const [applicationId, actor] of [
        [id, member],
        [id, viewer],
        [inactiveId, owner],
        [investorId, owner],
      ] as const) {
        expectContractResponse(
          operation,
          await submit(applicationId, actor.accessToken).expect(403),
        );
      }
      const requestId = randomUUID();
      const errors = [];
      for (const [applicationId, actor] of [
        [randomUUID(), owner],
        [id, outsider],
        [id, suspended],
      ] as const) {
        const response = await submit(applicationId, actor.accessToken)
          .set('X-Request-Id', requestId)
          .expect(404);
        expectContractResponse(operation, response);
        errors.push(JSON.stringify(response.body));
      }
      expect(new Set(errors).size).toBe(1);
      expect((await audits([requestId])).rows).toEqual([]);
      for (const applicationId of [id, inactiveId, investorId]) {
        expect((await stored(applicationId)).rows[0].status).toBe('draft');
      }
    });

    test('rejects incomplete drafts, changed amounts and currencies, and missing or foreign sources', async () => {
      const { owner, org } = await fixture();
      const outside = await registerAndLogin('s6-financing-submit-source');
      const otherOrg = await seedOrg(outside.user.id);
      const foreignInvoice = await seedInvoice(otherOrg, { status: 'submitted' });
      const { id, sourceResourceId } = await draft(org, owner.accessToken);
      const requestIds = [];
      for (const [purpose, amount, currency, sourceId] of [
        ['"  "', '1000.0000', 'USD', sourceResourceId],
        ['"Working capital"', '1000.0001', 'USD', sourceResourceId],
        ['"Working capital"', '1000.0000', 'NGN', sourceResourceId],
        ['"Working capital"', '1000.0000', 'USD', foreignInvoice],
        ['"Working capital"', '1000.0000', 'USD', randomUUID()],
      ]) {
        await database.query(
          'UPDATE public.financing_applications SET purpose = $1, requested_amount = $2, currency = $3, source_resource_id = $4 WHERE id = $5',
          [purpose, amount, currency, sourceId, id],
        );
        const requestId = randomUUID();
        requestIds.push(requestId);
        expectContractResponse(
          operation,
          await submit(id, owner.accessToken).set('X-Request-Id', requestId).expect(422),
        );
      }
      expect((await stored(id)).rows[0].status).toBe('draft');
      expect((await audits(requestIds)).rows).toEqual([]);
    });

    test('blocks sources before or after submitted, including a source change committed during the request', async () => {
      const { owner, org } = await fixture();
      const invoice = await draft(org, owner.accessToken);
      const order = await draft(org, owner.accessToken, 'purchase_order_financing');
      await database.query(
        "UPDATE public.purchase_orders SET status = 'under_review' WHERE id = $1",
        [order.sourceResourceId],
      );
      expectContractResponse(operation, await submit(order.id, owner.accessToken).expect(422));

      await database.query("UPDATE public.invoices SET status = 'draft' WHERE id = $1", [
        invoice.sourceResourceId,
      ]);
      expectContractResponse(operation, await submit(invoice.id, owner.accessToken).expect(422));
      await database.query("UPDATE public.invoices SET status = 'submitted' WHERE id = $1", [
        invoice.sourceResourceId,
      ]);

      const writer = await database.connect();
      try {
        await writer.query('BEGIN');
        const pid = (await writer.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!
          .pid;
        await writer.query("UPDATE public.invoices SET status = 'under_review' WHERE id = $1", [
          invoice.sourceResourceId,
        ]);
        const requestId = randomUUID();
        const pending = submit(invoice.id, owner.accessToken)
          .set('X-Request-Id', requestId)
          .then((response) => response);
        let waiting = false;
        for (let attempt = 0; attempt < 75; attempt++) {
          const blocked = await database.query(
            'SELECT 1 FROM pg_stat_activity WHERE $1 = ANY(pg_blocking_pids(pid))',
            [pid],
          );
          if (blocked.rows.length > 0) {
            waiting = true;
            break;
          }
          await new Promise((resolve) => setTimeout(resolve, 10));
        }
        await writer.query('COMMIT');
        const response = await pending;
        expect(waiting).toBe(true);
        expect(response.status).toBe(422);
        expectContractResponse(operation, response);
        expect((await stored(invoice.id)).rows[0].status).toBe('draft');
        expect((await audits([requestId])).rows).toEqual([]);
      } finally {
        await writer.query('ROLLBACK');
        writer.release();
      }
    });

    test('creates one transition and audit across concurrent attempts and rejects repeats', async () => {
      const { owner, org } = await fixture();
      const other = await registerAndLogin('s6-financing-submit-concurrent');
      await seedOrgMember(org, other.user.id, 'finance');
      const { id } = await draft(org, owner.accessToken);
      const [ownerRequest, otherRequest, repeatRequest] = [
        randomUUID(),
        randomUUID(),
        randomUUID(),
      ] as const;
      const results = await Promise.all([
        submit(id, owner.accessToken).set('X-Request-Id', ownerRequest),
        submit(id, other.accessToken).set('X-Request-Id', otherRequest),
      ]);
      expect(results.map((response) => response.status).sort()).toEqual([202, 409]);
      for (const response of results) expectContractResponse(operation, response);
      const winner = results.find((response) => response.status === 202)!;
      expectContractResponse(
        operation,
        await submit(id, owner.accessToken).set('X-Request-Id', repeatRequest).expect(409),
      );
      const { rows } = await audits([ownerRequest, otherRequest, repeatRequest]);
      expect(rows).toEqual([
        expect.objectContaining({ request_id: winner.body.meta.requestId, result: 'success' }),
      ]);
      expect((await stored(id)).rows[0].status).toBe('submitted');

      const terminalId = await seedApplication(org, 'rejected');
      expectContractResponse(operation, await submit(terminalId, owner.accessToken).expect(409));
    });

    test('rolls back submission if the success audit fails', async () => {
      const { owner, org } = await fixture();
      const { id } = await draft(org, owner.accessToken);
      const before = (await stored(id)).rows;
      const requestId = 's6-financing-submit-audit-rollback';
      await database.query(
        `ALTER TABLE public.identity_audit_events ADD CONSTRAINT test_financing_submission_audit
         CHECK (request_id <> 's6-financing-submit-audit-rollback') NOT VALID`,
      );
      try {
        expectContractResponse(
          operation,
          await submit(id, owner.accessToken).set('X-Request-Id', requestId).expect(500),
        );
        expect((await stored(id)).rows).toEqual(before);
        expect((await audits([requestId])).rows).toEqual([]);
      } finally {
        await database.query(
          'ALTER TABLE public.identity_audit_events DROP CONSTRAINT test_financing_submission_audit',
        );
      }
      expectContractResponse(operation, await submit(id, owner.accessToken).expect(202));
    });

    test('applies the existing access-session rate limit', async () => {
      const id = randomUUID();
      for (let attempt = 0; attempt < accessSessionAttemptsPerSource; attempt++) {
        await submit(id).expect(401);
      }
      expectContractResponse(operation, await submit(id).expect(429));
    });
  });

  describe('Sprint 6 withdrawFinancingApplication', () => {
    const path = '/api/v1/financing-applications';
    const operation = 'withdrawFinancingApplication';
    let withdrawalApp: INestApplication;

    beforeEach(async () => {
      withdrawalApp = await startApi(testDatabaseUrl, 'test');
    });

    afterEach(async () => {
      await withdrawalApp?.close();
    });

    const withdraw = (id: string, accessToken?: string) => {
      const call = request(withdrawalApp.getHttpServer()).post(`${path}/${id}/withdraw`);
      return accessToken === undefined ? call : auth(call, accessToken);
    };

    const stored = (id: string) =>
      database.query('SELECT status, updated_at FROM public.financing_applications WHERE id = $1', [
        id,
      ]);
    const audits = (ids: string[]) =>
      database.query(
        'SELECT request_id, actor_user_id, action, occurred_at FROM public.identity_audit_events WHERE request_id = ANY($1)',
        [ids],
      );

    async function fixture() {
      const owner = await registerAndLogin('s6-financing-withdraw-owner');
      const org = await seedOrg(owner.user.id);
      const sourceId = await seedOrder(org, 'submitted');
      const payload = {
        organizationId: org,
        productType: 'purchase_order_financing',
        sourceResourceId: sourceId,
        requestedAmount: '9007199254740993.0123',
        currency: 'NGN',
        purpose: 'Working capital',
      };
      const create = () =>
        auth(request(withdrawalApp.getHttpServer()).post(path), owner.accessToken).send(payload);
      const created = await create().expect(201);
      return { owner, org, sourceId, create, id: created.body.data.id as string };
    }

    test('withdraws from all four eligible states for approved roles even after the source advances', async () => {
      const { owner, org, sourceId, id } = await fixture();
      const admin = await registerAndLogin('s6-financing-withdraw-admin');
      const finance = await registerAndLogin('s6-financing-withdraw-finance');
      await seedOrgMember(org, admin.user.id, 'admin');
      await seedOrgMember(org, finance.user.id, 'finance');
      await database.query(
        "UPDATE public.purchase_orders SET status = 'under_review' WHERE id = $1",
        [sourceId],
      );
      const readSource = () =>
        database.query('SELECT * FROM public.purchase_orders WHERE id = $1', [sourceId]);
      const sourceBefore = (await readSource()).rows;
      for (const [state, actor] of [
        ['draft', owner],
        ['submitted', admin],
        ['under_review', finance],
        ['more_information_required', owner],
      ] as const) {
        await database.query(
          "UPDATE public.financing_applications SET status = $1, updated_at = '2026-01-02T00:00:00Z' WHERE id = $2",
          [state, id],
        );
        const requestId = randomUUID();
        const response = await withdraw(id, actor.accessToken)
          .set('X-Request-Id', requestId)
          .expect('X-Request-Id', requestId)
          .expect(200);
        expectContractResponse(operation, response);
        expect(response.body.meta.requestId).toBe(requestId);
        const updatedAt = new Date(response.body.data.updatedAt);
        expect(response.body.data).toMatchObject({
          id,
          organizationId: org,
          sourceResourceId: sourceId,
          status: 'withdrawn',
        });
        expect((await stored(id)).rows).toEqual([{ status: 'withdrawn', updated_at: updatedAt }]);
        expect((await audits([requestId])).rows).toEqual([
          {
            request_id: requestId,
            actor_user_id: actor.user.id,
            action: 'financing_application.withdrawn',
            occurred_at: updatedAt,
          },
        ]);
      }
      expect((await readSource()).rows).toEqual(sourceBefore);
    });

    test('validates the UUID, empty body and bearer session', async () => {
      const { owner, id } = await fixture();
      for (const credential of [undefined, 'invalid', token()]) {
        expectContractResponse(
          operation,
          await withdraw(id, credential).expect('WWW-Authenticate', 'Bearer').expect(401),
        );
      }
      expectContractResponse(operation, await withdraw('invalid', owner.accessToken).expect(400));
      expectContractResponse(operation, await withdraw(id, owner.accessToken).send({}).expect(400));
      expect((await stored(id)).rows[0].status).toBe('draft');
    });

    test('enforces tenant permissions on withdrawals and retries', async () => {
      const { owner, org, id } = await fixture();
      const finance = await registerAndLogin('s6-financing-withdraw-revoked');
      const member = await registerAndLogin('s6-financing-withdraw-member');
      const viewer = await registerAndLogin('s6-financing-withdraw-viewer');
      const outsider = await registerAndLogin('s6-financing-withdraw-outsider');
      await seedOrgMember(org, finance.user.id, 'finance');
      await seedOrgMember(org, member.user.id, 'member');
      await seedOrgMember(org, viewer.user.id, 'viewer');
      const investor = await seedOrg(owner.user.id, 'investor');
      const investorId = await seedApplication(investor, 'withdrawn');
      expectContractResponse(operation, await withdraw(id, finance.accessToken).expect(200));

      await database.query(
        "UPDATE public.organization_members SET status = 'suspended' WHERE organization_id = $1 AND user_id = $2",
        [org, finance.user.id],
      );
      const requestId = randomUUID();
      const errors = [];
      for (const [appId, actor] of [
        [randomUUID(), owner],
        [id, outsider],
        [id, finance],
      ] as const) {
        const response = await withdraw(appId, actor.accessToken)
          .set('X-Request-Id', requestId)
          .expect(404);
        expectContractResponse(operation, response);
        errors.push(response.body);
      }
      expect(errors).toEqual([errors[0], errors[0], errors[0]]);

      for (const actor of [member, viewer]) {
        expectContractResponse(operation, await withdraw(id, actor.accessToken).expect(403));
      }
      expectContractResponse(operation, await withdraw(investorId, owner.accessToken).expect(403));
      await database.query("UPDATE public.organizations SET status = 'suspended' WHERE id = $1", [
        org,
      ]);
      expectContractResponse(operation, await withdraw(id, owner.accessToken).expect(403));
      expect((await audits([requestId])).rows).toEqual([]);
    });

    test('returns a conflict for every ineligible state', async () => {
      const { owner, id } = await fixture();
      const requestIds = [];
      for (const status of [
        'approved',
        'rejected',
        'funding',
        'funded',
        'repayment',
        'completed',
        'defaulted',
      ]) {
        await database.query('UPDATE public.financing_applications SET status = $1 WHERE id = $2', [
          status,
          id,
        ]);
        const before = (await stored(id)).rows;
        const requestId = randomUUID();
        requestIds.push(requestId);
        expectContractResponse(
          operation,
          await withdraw(id, owner.accessToken).set('X-Request-Id', requestId).expect(409),
        );
        expect((await stored(id)).rows).toEqual(before);
      }
      expect((await audits(requestIds)).rows).toEqual([]);
    });

    test('commits one withdrawal across concurrent calls and permits a new eligible draft', async () => {
      const { owner, org, id, create } = await fixture();
      const finance = await registerAndLogin('s6-financing-withdraw-concurrent');
      await seedOrgMember(org, finance.user.id, 'finance');
      const firstId = randomUUID();
      const secondId = randomUUID();
      const retryId = randomUUID();
      const [first, second] = await Promise.all([
        withdraw(id, owner.accessToken).set('X-Request-Id', firstId).expect(200),
        withdraw(id, finance.accessToken).set('X-Request-Id', secondId).expect(200),
      ]);
      const retry = await withdraw(id, owner.accessToken).set('X-Request-Id', retryId).expect(200);
      for (const response of [first, second, retry]) expectContractResponse(operation, response);
      expect(second.body.data).toEqual(first.body.data);
      expect(retry.body.data).toEqual(first.body.data);
      expect(retry.body.meta.requestId).toBe(retryId);
      const { rows } = await audits([firstId, secondId, retryId]);
      expect(rows).toHaveLength(1);
      expect([firstId, secondId]).toContain(rows[0].request_id);
      expect(rows[0].action).toBe('financing_application.withdrawn');
      const created = await create().expect(201);
      expect(created.body.data.id).not.toBe(id);
      expect((await stored(id)).rows[0].status).toBe('withdrawn');
    });

    test.each(['withdraw', 'submit'] as const)(
      'serializes submission and withdrawal when %s reaches the row first',
      async (firstAction) => {
        const { owner, org, id } = await fixture();
        const finance = await registerAndLogin('s6-financing-withdraw-race');
        await seedOrgMember(org, finance.user.id, 'finance');
        const submit = () =>
          auth(
            request(withdrawalApp.getHttpServer()).post(`${path}/${id}/submit`),
            finance.accessToken,
          );
        const withdrawId = randomUUID();
        const submitId = randomUUID();
        const withdrawal = withdraw(id, owner.accessToken).set('X-Request-Id', withdrawId);
        const submission = submit().set('X-Request-Id', submitId);
        const writer = await database.connect();

        try {
          await writer.query('BEGIN');
          const pid = (await writer.query<{ pid: number }>('SELECT pg_backend_pid() AS pid'))
            .rows[0]!.pid;
          await writer.query(
            'SELECT id FROM public.financing_applications WHERE id = $1 FOR UPDATE',
            [id],
          );
          const first = (firstAction === 'withdraw' ? withdrawal : submission).then(
            (response) => response,
          );
          let waiting = false;
          for (let attempt = 0; attempt < 75; attempt++) {
            const result = await database.query(
              'SELECT 1 FROM pg_stat_activity WHERE $1 = ANY(pg_blocking_pids(pid))',
              [pid],
            );
            if (result.rows.length > 0) {
              waiting = true;
              break;
            }
            await new Promise((resolve) => setTimeout(resolve, 10));
          }

          const second = (firstAction === 'withdraw' ? submission : withdrawal).then(
            (response) => response,
          );
          await writer.query('COMMIT');
          const [firstResponse, secondResponse] = await Promise.all([first, second]);
          expect(waiting).toBe(true);
          const [withdrawn, submitted] =
            firstAction === 'withdraw'
              ? [firstResponse, secondResponse]
              : [secondResponse, firstResponse];
          expect(withdrawn.status).toBe(200);
          expect(submitted.status).toBe(firstAction === 'withdraw' ? 409 : 202);
          expectContractResponse(operation, withdrawn);
          expectContractResponse('submitFinancingApplication', submitted);
          expect((await stored(id)).rows[0].status).toBe('withdrawn');
          const { rows } = await audits([withdrawId, submitId]);
          expect(rows.map((row) => row.action).sort()).toEqual(
            firstAction === 'withdraw'
              ? ['financing_application.withdrawn']
              : ['financing_application.submitted', 'financing_application.withdrawn'],
          );
        } finally {
          await writer.query('ROLLBACK');
          writer.release();
        }
      },
    );

    test('rolls back withdrawal if the audit write fails', async () => {
      const { owner, id } = await fixture();
      const before = (await stored(id)).rows;
      const requestId = 's6-financing-withdraw-audit-rollback';
      await database.query(
        `ALTER TABLE public.identity_audit_events ADD CONSTRAINT test_financing_withdrawal_audit
         CHECK (request_id <> 's6-financing-withdraw-audit-rollback') NOT VALID`,
      );
      try {
        expectContractResponse(
          operation,
          await withdraw(id, owner.accessToken).set('X-Request-Id', requestId).expect(500),
        );
        expect((await stored(id)).rows).toEqual(before);
        expect((await audits([requestId])).rows).toEqual([]);
      } finally {
        await database.query(
          'ALTER TABLE public.identity_audit_events DROP CONSTRAINT test_financing_withdrawal_audit',
        );
      }
      expectContractResponse(operation, await withdraw(id, owner.accessToken).expect(200));
    });

    test('applies the existing access-session rate limit', async () => {
      const id = randomUUID();
      for (let attempt = 0; attempt < accessSessionAttemptsPerSource; attempt++) {
        await withdraw(id).expect(401);
      }
      expectContractResponse(operation, await withdraw(id).expect(429));
    });
  });

  describe('Sprint 6 listFinancingProducts', () => {
    const path = '/api/v1/financing-products';
    const operation = 'listFinancingProducts';
    const vendorRoles = ['owner', 'admin', 'finance', 'member', 'viewer'] as const;
    let productsApp: INestApplication;

    beforeEach(async () => {
      productsApp = await startApi(testDatabaseUrl, 'test');
    });

    afterEach(async () => {
      await productsApp?.close();
    });

    const list = (accessToken?: string) => {
      const call = request(productsApp.getHttpServer()).get(path);
      return accessToken === undefined ? call : auth(call, accessToken);
    };

    const products = [
      { code: 'invoice_discounting', name: 'Invoice Discounting' },
      { code: 'purchase_order_financing', name: 'Purchase Order Financing' },
    ].map((entry) => ({
      ...entry,
      enabled: true,
      minimumAmount: null,
      maximumAmount: null,
      currency: null,
    }));

    test('returns the same approved catalogue for all five roles across vendor tenants', async () => {
      const owner = await registerAndLogin('s6-products-owner');
      const org = await seedOrg(owner.user.id);
      const otherOwner = await registerAndLogin('s6-products-other-tenant');
      await seedOrg(otherOwner.user.id);
      const readers = [owner, otherOwner];
      for (const role of vendorRoles.slice(1)) {
        const reader = await registerAndLogin(`s6-products-${role}`);
        await seedOrgMember(org, reader.user.id, role);
        readers.push(reader);
      }
      for (const reader of readers) {
        const requestId = randomUUID();
        const listed = await list(reader.accessToken)
          .set('X-Request-Id', requestId)
          .expect('X-Request-Id', requestId)
          .expect(200);
        expectContractResponse(operation, listed);
        expect(listed.body).toEqual({
          success: true,
          data: { products, page: { hasMore: false, nextCursor: null } },
          meta: { requestId },
        });
      }
    });

    test('keeps catalogue enablement aligned with actual application intake', async () => {
      const owner = await registerAndLogin('s6-products-intake');
      const organizationId = await seedOrg(owner.user.id);
      const invoice = await seedInvoice(organizationId, { status: 'submitted' });
      const order = await seedOrder(organizationId, 'submitted');
      const listed = await list(owner.accessToken).expect(200);
      expectContractResponse(operation, listed);
      const enabled = listed.body.data.products.map((product: { code: string }) => product.code);
      for (const [productType, sourceResourceId, currency] of [
        ['invoice_discounting', invoice, 'USD'],
        ['purchase_order_financing', order, 'NGN'],
        ['invoice_factoring', invoice, 'USD'],
        ['rent_financing', invoice, 'USD'],
        ['salary_financing', invoice, 'USD'],
      ] as const) {
        const result = await auth(
          request(productsApp.getHttpServer()).post('/api/v1/financing-applications'),
          owner.accessToken,
        )
          .send({
            organizationId,
            productType,
            sourceResourceId,
            currency,
            purpose: 'Working capital',
            requestedAmount: '1',
          })
          .expect(enabled.includes(productType) ? 201 : 422);
        expectContractResponse('createFinancingApplication', result);
      }
    });

    test('uses cursor pagination and rejects invalid or unsupported queries', async () => {
      const owner = await registerAndLogin('s6-products-pages');
      await seedOrg(owner.user.id);
      const first = await list(owner.accessToken).query({ limit: 1 }).expect(200);
      expectContractResponse(operation, first);
      expect(first.body.data.products).toEqual(products.slice(0, 1));
      expect(first.body.data.page).toEqual({ hasMore: true, nextCursor: expect.any(String) });

      const next = await list(owner.accessToken)
        .query({ limit: 1, cursor: first.body.data.page.nextCursor })
        .expect(200);
      expectContractResponse(operation, next);
      expect(next.body.data).toEqual({
        products: products.slice(1),
        page: { hasMore: false, nextCursor: null },
      });

      const maximum = await list(owner.accessToken).query({ limit: 100 }).expect(200);
      expectContractResponse(operation, maximum);
      expect(maximum.body.data).toEqual({ products, page: { hasMore: false, nextCursor: null } });

      for (const query of [
        'cursor=',
        'cursor=invalid',
        'cursor=a&cursor=b',
        'limit=0',
        'limit=101',
        'limit=1.5',
        'limit=1&limit=2',
        'organizationId=foreign',
      ]) {
        expectContractResponse(operation, await list(owner.accessToken).query(query).expect(400));
      }
    });

    test('requires a valid session and active vendor membership on every page', async () => {
      const caller = await registerAndLogin('s6-products-access');
      const owner = await registerAndLogin('s6-products-access-owner');
      const org = await seedOrg(owner.user.id);
      await seedOrg(caller.user.id, 'investor');
      for (const credential of [undefined, 'invalid', token()]) {
        expectContractResponse(
          operation,
          await list(credential).expect('WWW-Authenticate', 'Bearer').expect(401),
        );
      }
      expectContractResponse(operation, await list(caller.accessToken).expect(403));

      await seedOrgMember(org, caller.user.id, 'viewer');
      const first = await list(caller.accessToken).query({ limit: 1 }).expect(200);
      const cursor = first.body.data.page.nextCursor;
      await database.query(
        "UPDATE public.organization_members SET status = 'suspended' WHERE organization_id = $1 AND user_id = $2",
        [org, caller.user.id],
      );
      expectContractResponse(
        operation,
        await list(caller.accessToken).query({ cursor }).expect(403),
      );

      await database.query("UPDATE public.organizations SET status = 'suspended' WHERE id = $1", [
        org,
      ]);
      expectContractResponse(operation, await list(owner.accessToken).expect(403));
    });

    test('returns the documented envelope if the access lookup fails', async () => {
      const caller = await registerAndLogin('s6-products-storage');
      const failure = jest
        .spyOn(productsApp.get(DatabaseService), 'hasFinancingReadAccess')
        .mockRejectedValueOnce(new Error('hidden storage error'));
      try {
        expectContractResponse(operation, await list(caller.accessToken).expect(500));
      } finally {
        failure.mockRestore();
      }
    });

    test('applies the existing access-session rate limit', async () => {
      for (let attempt = 0; attempt < accessSessionAttemptsPerSource; attempt++) {
        await list().expect(401);
      }
      expectContractResponse(operation, await list().expect(429));
    });
  });

  describe('Sprint 6 investment opportunities', () => {
    const operation = 'listInvestmentOpportunities';
    const path = '/api/v1/investment-opportunities';
    const fixtureIds: string[] = [];
    let marketplaceApp: INestApplication;

    beforeEach(async () => {
      marketplaceApp = await startApi(testDatabaseUrl, 'test');
    });

    afterEach(async () => {
      await marketplaceApp?.close();
      await database.query(
        'DELETE FROM public.investment_commitments WHERE opportunity_id = ANY($1)',
        [fixtureIds],
      );
      await database.query('DELETE FROM public.investment_opportunities WHERE id = ANY($1)', [
        fixtureIds.splice(0),
      ]);
    });

    function list(accessToken?: string) {
      const call = request(marketplaceApp.getHttpServer()).get(path);
      return accessToken === undefined ? call : auth(call, accessToken);
    }

    async function investor() {
      const caller = await registerAndLogin('s6-marketplace-investor');
      const org = await seedOrg(caller.user.id, 'investor');
      return { ...caller, org };
    }

    async function seedOpportunity({
      id = randomUUID(),
      sourceId = randomUUID(),
      sourceType = 'invoice_discounting',
      status = 'published',
      targetAmount = '9007199254740993.0123',
      publishedAt = new Date(Date.now() - 60000).toISOString(),
      closesAt = new Date(Date.now() + 3600000).toISOString(),
    }: {
      id?: string;
      sourceId?: string;
      sourceType?: string;
      status?: string;
      targetAmount?: string;
      publishedAt?: string | null;
      closesAt?: string;
    } = {}) {
      await database.query(
        `INSERT INTO public.investment_opportunities
          (id, title, summary, source_type, source_resource_id, target_amount, committed_amount,
           currency, indicative_return_rate, disclosure_version, status, published_at, closes_at)
         VALUES ($1, 'Working capital', 'Marketplace summary', $2, $3, $7,
                 '1000.0010', 'NGN', NULL, 'v1', $4, $5, $6)`,
        [id, sourceType, sourceId, status, publishedAt, closesAt, targetAmount],
      );
      fixtureIds.push(id);
      return id;
    }

    test('returns the approved publication including source ID to all five roles across investor tenants', async () => {
      const owner = await investor();
      const other = await investor();
      const vendor = await registerAndLogin('s6-marketplace-source-owner');
      const vendorOrg = await seedOrg(vendor.user.id);
      const sourceId = await seedInvoice(vendorOrg, { status: 'submitted' });
      const closesAt = new Date(Date.now() + 1800000).toISOString();
      const id = await seedOpportunity({ sourceId, closesAt });
      const readers = [owner, other];
      for (const role of ['admin', 'finance', 'member', 'viewer']) {
        const reader = await registerAndLogin(`s6-marketplace-${role}`);
        await seedOrgMember(owner.org, reader.user.id, role);
        readers.push({ ...reader, org: owner.org });
      }
      for (const reader of readers) {
        const requestId = randomUUID();
        const response = await list(reader.accessToken)
          .set('X-Request-Id', requestId)
          .expect('X-Request-Id', requestId)
          .expect(200);
        expectContractResponse(operation, response);
        expect(response.body).toEqual({
          success: true,
          data: {
            opportunities: [
              {
                id,
                title: 'Working capital',
                summary: 'Marketplace summary',
                sourceType: 'invoice_discounting',
                sourceResourceId: sourceId,
                targetAmount: '9007199254740993.0123',
                committedAmount: '1000.0010',
                currency: 'NGN',
                indicativeReturnRate: null,
                disclosureVersion: 'v1',
                status: 'published',
                closesAt: closesAt.replace('Z', '000Z'),
              },
            ],
            page: { hasMore: false, nextCursor: null },
          },
          meta: { requestId },
        });
      }
      await auth(
        request(marketplaceApp.getHttpServer()).get(`/api/v1/invoices/${sourceId}`),
        owner.accessToken,
      ).expect(404);
    });

    test('excludes records without current publication and never derives listings from source state', async () => {
      const caller = await investor();
      const vendor = await registerAndLogin('s6-marketplace-source-only');
      const vendorOrg = await seedOrg(vendor.user.id);
      await seedInvoice(vendorOrg, { status: 'listed' });
      await seedApplication(vendorOrg, 'approved');
      await seedOpportunity({ publishedAt: null });
      await seedOpportunity({ publishedAt: new Date(Date.now() + 60000).toISOString() });
      for (const status of ['fully_committed', 'closed', 'cancelled']) {
        await seedOpportunity({ status });
      }
      const cutoff = await seedOpportunity();
      await database.query(
        'UPDATE public.investment_opportunities SET closes_at = statement_timestamp() WHERE id = $1',
        [cutoff],
      );
      const response = await list(caller.accessToken).expect(200);
      expectContractResponse(operation, response);
      expect(response.body.data).toEqual({
        opportunities: [],
        page: { hasMore: false, nextCursor: null },
      });
    });

    test('paginates by closing time and UUID at database precision and binds the cursor to caller and filter', async () => {
      const caller = await investor();
      const other = await investor();
      const tiedAt = new Date(Date.now() + 600000).toISOString().replace('Z', '123Z');
      const laterAt = tiedAt.replace('123Z', '124Z');
      const prefix = randomUUID().slice(0, -1);
      const firstId = await seedOpportunity({ id: `${prefix}2`, closesAt: tiedAt });
      const secondId = await seedOpportunity({ id: `${prefix}3`, closesAt: tiedAt });
      const lastId = await seedOpportunity({ id: `${prefix}1`, closesAt: laterAt });
      await seedOpportunity({ sourceType: 'purchase_order', closesAt: tiedAt });

      const filter = { sourceType: 'invoice_discounting', limit: 1 };
      const first = await list(caller.accessToken).query(filter).expect(200);
      expectContractResponse(operation, first);
      expect(first.body.data.opportunities).toMatchObject([{ id: firstId, closesAt: tiedAt }]);
      const cursor = first.body.data.page.nextCursor as string;
      expect(first.body.data.page.hasMore).toBe(true);
      const second = await list(caller.accessToken)
        .query({ ...filter, cursor })
        .expect(200);
      expectContractResponse(operation, second);
      expect(second.body.data.opportunities).toMatchObject([{ id: secondId }]);
      const third = await list(caller.accessToken)
        .query({ ...filter, cursor: second.body.data.page.nextCursor })
        .expect(200);
      expectContractResponse(operation, third);
      expect(third.body.data.opportunities).toMatchObject([{ id: lastId, closesAt: laterAt }]);
      expect(third.body.data.page).toEqual({ hasMore: false, nextCursor: null });

      const modified = cursor.slice(0, -1) + (cursor.endsWith('A') ? 'B' : 'A');
      for (const response of [
        await list(other.accessToken)
          .query({ ...filter, cursor })
          .expect(400),
        await list(caller.accessToken).query({ sourceType: 'purchase_order', cursor }).expect(400),
        await list(caller.accessToken)
          .query({ ...filter, cursor: modified })
          .expect(400),
      ]) {
        expectContractResponse(operation, response);
      }
      const empty = await list(caller.accessToken).query({ sourceType: 'rent' }).expect(200);
      expectContractResponse(operation, empty);
      expect(empty.body.data).toEqual({
        opportunities: [],
        page: { hasMore: false, nextCursor: null },
      });
    });

    test('rechecks publication and closing time between pages', async () => {
      const caller = await investor();
      const firstId = await seedOpportunity();
      const expiredId = await seedOpportunity();
      const cancelledId = await seedOpportunity();
      await database.query(
        `UPDATE public.investment_opportunities AS opportunity
         SET closes_at = statement_timestamp() + timing.delay
         FROM (VALUES ($1::uuid, interval '2 seconds'), ($2::uuid, interval '3 seconds'),
                      ($3::uuid, interval '1 hour')) AS timing(id, delay)
         WHERE opportunity.id = timing.id`,
        [firstId, expiredId, cancelledId],
      );
      const first = await list(caller.accessToken).query({ limit: 1 }).expect(200);
      expectContractResponse(operation, first);
      expect(first.body.data.opportunities).toMatchObject([{ id: firstId }]);
      expect(first.body.data.page.hasMore).toBe(true);
      await database.query(
        "UPDATE public.investment_opportunities SET status = 'cancelled' WHERE id = $1",
        [cancelledId],
      );
      await database.query(
        `SELECT pg_sleep(GREATEST(0, EXTRACT(EPOCH FROM (closes_at - clock_timestamp()))))
         FROM public.investment_opportunities WHERE id = $1`,
        [expiredId],
      );
      const next = await list(caller.accessToken)
        .query({ cursor: first.body.data.page.nextCursor })
        .expect(200);
      expectContractResponse(operation, next);
      expect(next.body.data).toEqual({
        opportunities: [],
        page: { hasMore: false, nextCursor: null },
      });
    }, 10000);

    test('checks investor access on every request and conceals data from ineligible callers', async () => {
      const owner = await investor();
      const reader = await registerAndLogin('s6-marketplace-access');
      await seedOrg(reader.user.id);
      await seedOpportunity();
      await seedOpportunity();
      for (const credential of [undefined, 'invalid', token()]) {
        expectContractResponse(
          operation,
          await list(credential).expect('WWW-Authenticate', 'Bearer').expect(401),
        );
      }
      expectContractResponse(operation, await list(reader.accessToken).expect(403));
      await seedOrgMember(owner.org, reader.user.id, 'viewer');
      const first = await list(reader.accessToken).query({ limit: 1 }).expect(200);
      await database.query(
        "UPDATE public.organization_members SET status = 'suspended' WHERE organization_id = $1 AND user_id = $2",
        [owner.org, reader.user.id],
      );
      expectContractResponse(
        operation,
        await list(reader.accessToken)
          .query({ cursor: first.body.data.page.nextCursor })
          .expect(403),
      );
      await database.query("UPDATE public.organizations SET status = 'suspended' WHERE id = $1", [
        owner.org,
      ]);
      expectContractResponse(operation, await list(owner.accessToken).expect(403));
    });

    test('validates the query and enforces the default and maximum limits', async () => {
      const caller = await investor();
      const { rows } = await database.query<{ id: string }>(
        `INSERT INTO public.investment_opportunities
          (id, title, source_type, source_resource_id, target_amount, committed_amount,
           currency, disclosure_version, status, published_at, closes_at)
         SELECT gen_random_uuid(), 'Opportunity', 'salary', gen_random_uuid(), 100, 0, 'NGN',
                'v1', 'published', statement_timestamp(), statement_timestamp() + interval '1 hour'
         FROM generate_series(1, 101)
         RETURNING id`,
      );
      fixtureIds.push(...rows.map(({ id }) => id));
      const standard = await list(caller.accessToken).query({ sourceType: 'salary' }).expect(200);
      const maximum = await list(caller.accessToken)
        .query({ sourceType: 'salary', limit: 100 })
        .expect(200);
      for (const response of [standard, maximum]) expectContractResponse(operation, response);
      expect(standard.body.data.opportunities).toHaveLength(20);
      expect(maximum.body.data.opportunities).toHaveLength(100);
      expect(maximum.body.data.page.hasMore).toBe(true);
      for (const query of [
        'sourceType=constructor',
        'sourceType=Invoice_discounting',
        'sourceType=rent&sourceType=salary',
        'limit=0',
        'limit=101',
        'limit=1.5',
        'limit=1&limit=2',
        'cursor=',
        'cursor=invalid',
        'cursor=a&cursor=b',
        'organizationId=other',
      ]) {
        expectContractResponse(operation, await list(caller.accessToken).query(query).expect(400));
      }
    });

    test('uses the documented envelope on storage failure', async () => {
      const caller = await investor();
      const failure = jest
        .spyOn(marketplaceApp.get(DatabaseService), 'listInvestmentOpportunities')
        .mockRejectedValueOnce(new Error('hidden storage error'));
      try {
        expectContractResponse(operation, await list(caller.accessToken).expect(500));
      } finally {
        failure.mockRestore();
      }
    });

    test('enforces the existing access-session rate limit', async () => {
      for (let attempt = 0; attempt < accessSessionAttemptsPerSource; attempt++) {
        await list().expect(401);
      }
      expectContractResponse(operation, await list().expect(429));
    });
    describe('getInvestmentOpportunity', () => {
      const detailOperation = 'getInvestmentOpportunity';

      function get(id: string, accessToken?: string) {
        const call = request(marketplaceApp.getHttpServer()).get(`${path}/${id}`);
        return accessToken === undefined ? call : auth(call, accessToken);
      }

      test('returns the list projection with the stored disclosure version for every read role', async () => {
        const owner = await investor();
        const other = await investor();
        const sourceId = randomUUID();
        const id = await seedOpportunity({ sourceId });
        await database.query(
          "UPDATE public.investment_opportunities SET disclosure_version = 'review-v3' WHERE id = $1",
          [id],
        );
        const listing = await list(owner.accessToken).expect(200);
        const expected = listing.body.data.opportunities.find(
          (entry: { id: string }) => entry.id === id,
        );
        expect(expected).toMatchObject({
          id,
          sourceResourceId: sourceId,
          disclosureVersion: 'review-v3',
          committedAmount: '1000.0010',
        });

        const readers = [owner, other];
        for (const role of ['admin', 'finance', 'member', 'viewer']) {
          const reader = await registerAndLogin(`s6-marketplace-detail-${role}`);
          await seedOrgMember(owner.org, reader.user.id, role);
          readers.push({ ...reader, org: owner.org });
        }
        for (const reader of readers) {
          const requestId = randomUUID();
          const response = await get(id, reader.accessToken)
            .set('X-Request-Id', requestId)
            .expect('X-Request-Id', requestId)
            .expect(200);
          expectContractResponse(detailOperation, response);
          expect(response.body).toEqual({ success: true, data: expected, meta: { requestId } });
        }
      });

      test('returns the same 404 for unknown and non-current publications', async () => {
        const caller = await investor();
        const expired = await seedOpportunity();
        await database.query(
          'UPDATE public.investment_opportunities SET closes_at = statement_timestamp() WHERE id = $1',
          [expired],
        );
        const hidden = [
          randomUUID(),
          expired,
          await seedOpportunity({ publishedAt: null }),
          await seedOpportunity({ publishedAt: new Date(Date.now() + 60000).toISOString() }),
        ];
        for (const status of ['fully_committed', 'closed', 'cancelled']) {
          hidden.push(await seedOpportunity({ status }));
        }
        const requestId = randomUUID();
        const errors = [];
        for (const id of hidden) {
          const response = await get(id, caller.accessToken)
            .set('X-Request-Id', requestId)
            .expect(404);
          expectContractResponse(detailOperation, response);
          errors.push(JSON.stringify(response.body));
        }
        expect(new Set(errors).size).toBe(1);
      });

      test('validates the UUID and session and rechecks marketplace membership before returning details', async () => {
        const owner = await investor();
        const reader = await registerAndLogin('s6-marketplace-detail-access');
        await seedOrg(reader.user.id);
        const id = await seedOpportunity();
        expectContractResponse(
          detailOperation,
          await get('invalid', owner.accessToken).expect(400),
        );
        for (const credential of [undefined, 'invalid', token()]) {
          expectContractResponse(
            detailOperation,
            await get(id, credential).expect('WWW-Authenticate', 'Bearer').expect(401),
          );
        }
        const requestId = randomUUID();
        const known = await get(id, reader.accessToken).set('X-Request-Id', requestId).expect(403);
        const unknown = await get(randomUUID(), reader.accessToken)
          .set('X-Request-Id', requestId)
          .expect(403);
        for (const response of [known, unknown]) expectContractResponse(detailOperation, response);
        expect(known.body).toEqual(unknown.body);

        await seedOrgMember(owner.org, reader.user.id, 'viewer');
        expectContractResponse(detailOperation, await get(id, reader.accessToken).expect(200));
        await database.query(
          "UPDATE public.organization_members SET status = 'suspended' WHERE organization_id = $1 AND user_id = $2",
          [owner.org, reader.user.id],
        );
        expectContractResponse(detailOperation, await get(id, reader.accessToken).expect(403));
        await database.query("UPDATE public.organizations SET status = 'suspended' WHERE id = $1", [
          owner.org,
        ]);
        expectContractResponse(detailOperation, await get(id, owner.accessToken).expect(403));
      });

      test('uses the documented envelope on storage failure', async () => {
        const caller = await investor();
        const failure = jest
          .spyOn(marketplaceApp.get(DatabaseService), 'getInvestmentOpportunity')
          .mockRejectedValueOnce(new Error('hidden storage error'));
        try {
          expectContractResponse(
            detailOperation,
            await get(randomUUID(), caller.accessToken).expect(500),
          );
        } finally {
          failure.mockRestore();
        }
      });

      test('enforces the existing access-session rate limit', async () => {
        const id = randomUUID();
        for (let attempt = 0; attempt < accessSessionAttemptsPerSource; attempt++) {
          await get(id).expect(401);
        }
        expectContractResponse(detailOperation, await get(id).expect(429));
      });
    });

    describe('createInvestmentCommitment', () => {
      const createOperation = 'createInvestmentCommitment';
      const createPath = (id: string) => `${path}/${id}/commitments`;
      const payload = (investorOrganizationId: string, amount = '1.0001') => ({
        investorOrganizationId,
        amount,
        currency: 'NGN',
        acknowledgedDisclosureVersion: 'v1',
      });

      function post(id: string, credential: string, key: string = randomUUID()) {
        return auth(request(marketplaceApp.getHttpServer()).post(createPath(id)), credential).set(
          'Idempotency-Key',
          key,
        );
      }

      async function capacity(opportunityId: string) {
        const { rows } = await database.query(
          'SELECT committed_amount, status FROM public.investment_opportunities WHERE id = $1',
          [opportunityId],
        );
        return rows[0];
      }

      test('uses the selected tenant, records disclosure and audit, and counts exact initiated capacity without a transaction', async () => {
        const caller = await investor();
        const selected = await seedOrg(caller.user.id, 'investor');
        const id = await seedOpportunity();
        const otherInvestor = await investor();
        const requestId = randomUUID();
        const response = await post(id, caller.accessToken)
          .set('X-Request-Id', requestId)
          .send(payload(selected, '9007199254739993.0113'))
          .expect('X-Request-Id', requestId)
          .expect(201);
        expectContractResponse(createOperation, response);
        expect(response.body).toEqual({
          success: true,
          data: {
            id: expect.any(String),
            opportunityId: id,
            investorOrganizationId: selected,
            amount: '9007199254739993.0113',
            currency: 'NGN',
            status: 'initiated',
            transactionId: null,
            createdAt: expect.any(String),
          },
          meta: { requestId },
        });
        expect(await capacity(id)).toEqual({
          committed_amount: '9007199254740993.0123',
          status: 'fully_committed',
        });
        const { rows } = await database.query(
          `SELECT c.actor_user_id, c.investor_organization_id, c.acknowledged_disclosure_version,
                  c.request_id, a.action, a.result
           FROM public.investment_commitments c
           JOIN public.identity_audit_events a
             ON a.request_id = c.request_id AND a.actor_user_id = c.actor_user_id
           WHERE c.id = $1`,
          [response.body.data.id],
        );
        expect(rows).toEqual([
          {
            actor_user_id: caller.user.id,
            investor_organization_id: selected,
            acknowledged_disclosure_version: 'v1',
            request_id: requestId,
            action: 'investment.commitment_created',
            result: 'success',
          },
        ]);
        expectContractResponse(
          createOperation,
          await post(id, otherInvestor.accessToken).send(payload(otherInvestor.org)).expect(404),
        );
      });

      test('checks authentication, request shape, key, and tenant permissions', async () => {
        const owner = await investor();
        const outsider = await investor();
        const id = await seedOpportunity();
        for (const call of [
          request(marketplaceApp.getHttpServer()).post(createPath(id)),
          post(id, 'invalid'),
          post(id, token()),
        ]) {
          expectContractResponse(
            createOperation,
            await call.send(payload(owner.org)).expect('WWW-Authenticate', 'Bearer').expect(401),
          );
        }
        for (const input of [
          { amount: '1', currency: 'NGN', acknowledgedDisclosureVersion: 'v1' },
          payload('invalid'),
          { ...payload(owner.org), amount: 1 },
          { ...payload(owner.org), amount: '1.00001' },
          { ...payload(owner.org), currency: 'ngn' },
          { ...payload(owner.org), acknowledgedDisclosureVersion: 1 },
          { ...payload(owner.org), status: 'initiated' },
        ]) {
          expectContractResponse(
            createOperation,
            await post(id, owner.accessToken).send(input).expect(400),
          );
        }
        for (const call of [
          post('invalid', owner.accessToken),
          auth(request(marketplaceApp.getHttpServer()).post(createPath(id)), owner.accessToken),
          post(id, owner.accessToken, 'too-short'),
          post(id, owner.accessToken, 'x'.repeat(129)),
        ]) {
          expectContractResponse(createOperation, await call.send(payload(owner.org)).expect(400));
        }

        const requestId = randomUUID();
        const hidden = [];
        for (const org of [randomUUID(), owner.org]) {
          const response = await post(id, outsider.accessToken)
            .set('X-Request-Id', requestId)
            .send(payload(org))
            .expect(404);
          expectContractResponse(createOperation, response);
          hidden.push(response.body);
        }
        expect(hidden[0]).toEqual(hidden[1]);
        for (const role of ['member', 'viewer', 'admin', 'finance']) {
          const actor = await registerAndLogin(`s6-commitment-${role}`);
          const org = await seedOrg(owner.user.id, 'investor');
          await seedOrgMember(org, actor.user.id, role);
          expectContractResponse(
            createOperation,
            await post(id, actor.accessToken)
              .send(payload(org))
              .expect(role === 'member' || role === 'viewer' ? 403 : 201),
          );
        }
        for (const org of [await seedOrg(owner.user.id), owner.org]) {
          if (org === owner.org) {
            await database.query(
              "UPDATE public.organizations SET status = 'suspended' WHERE id = $1",
              [org],
            );
          }
          expectContractResponse(
            createOperation,
            await post(id, owner.accessToken).send(payload(org)).expect(403),
          );
        }
      });

      test('applies the publication cutoff and rejects invalid amount, stale disclosure, and insufficient capacity', async () => {
        const caller = await investor();
        const id = await seedOpportunity({ targetAmount: '1001.0000' });
        const expired = await seedOpportunity();
        await database.query(
          'UPDATE public.investment_opportunities SET closes_at = statement_timestamp() WHERE id = $1',
          [expired],
        );
        const requestId = randomUUID();
        const hidden = [
          randomUUID(),
          expired,
          await seedOpportunity({ publishedAt: null }),
          await seedOpportunity({ publishedAt: new Date(Date.now() + 60000).toISOString() }),
          await seedOpportunity({ status: 'closed' }),
          await seedOpportunity({ status: 'cancelled' }),
        ];
        const errors = [];
        for (const hiddenId of hidden) {
          const response = await post(hiddenId, caller.accessToken)
            .set('X-Request-Id', requestId)
            .send(payload(caller.org))
            .expect(404);
          expectContractResponse(createOperation, response);
          errors.push(JSON.stringify(response.body));
        }
        expect(new Set(errors).size).toBe(1);
        for (const input of [
          payload(caller.org, '0.0000'),
          { ...payload(caller.org), currency: 'USD' },
        ]) {
          expectContractResponse(
            createOperation,
            await post(id, caller.accessToken).send(input).expect(422),
          );
        }
        for (const input of [
          payload(caller.org, '0.9991'),
          { ...payload(caller.org, '0.9990'), acknowledgedDisclosureVersion: 'v0' },
        ]) {
          expectContractResponse(
            createOperation,
            await post(id, caller.accessToken).send(input).expect(409),
          );
        }
        expect(await capacity(id)).toEqual({ committed_amount: '1000.0010', status: 'published' });
      });

      test('replays once across sessions, rejects changed commands and duplicate tenants, and reauthorizes after closure', async () => {
        const caller = await investor();
        const id = await seedOpportunity();
        const otherOpportunity = await seedOpportunity();
        const secondSession = await seedSession(caller.user.id);
        const secondOrg = await seedOrg(caller.user.id, 'investor');
        const key = randomUUID();
        const input = payload(caller.org);
        const [created, replay] = await Promise.all([
          post(id, caller.accessToken, key).send(input).expect(201),
          post(id, secondSession.accessToken, key).send(input).expect(201),
        ]);
        for (const reply of [created, replay]) expectContractResponse(createOperation, reply);
        expect(created.body.data).toEqual(replay.body.data);
        expect(await capacity(id)).toEqual({ committed_amount: '1001.0011', status: 'published' });
        for (const [opportunity, changed] of [
          [otherOpportunity, input],
          [id, payload(secondOrg)],
          [id, payload(caller.org, '2.0001')],
          [id, { ...input, currency: 'USD' }],
          [id, { ...input, acknowledgedDisclosureVersion: 'v2' }],
        ] as const) {
          expectContractResponse(
            createOperation,
            await post(opportunity, caller.accessToken, key).send(changed).expect(409),
          );
        }
        const colleague = await registerAndLogin('s6-commitment-colleague');
        await seedOrgMember(caller.org, colleague.user.id, 'finance');
        const sameTenant = await Promise.all([
          post(otherOpportunity, caller.accessToken).send(input),
          post(otherOpportunity, colleague.accessToken).send(input),
        ]);
        expect(sameTenant.map(({ status }) => status).sort()).toEqual([201, 409]);
        sameTenant.forEach((reply) => expectContractResponse(createOperation, reply));
        expect(await capacity(otherOpportunity)).toEqual({
          committed_amount: '1001.0011',
          status: 'published',
        });
        expectContractResponse(
          createOperation,
          await post(id, colleague.accessToken).send(input).expect(409),
        );
        expectContractResponse(
          createOperation,
          await post(id, caller.accessToken, key).send(payload(caller.org)).expect(201),
        );
        await database.query(
          "UPDATE public.investment_opportunities SET status = 'closed', disclosure_version = 'v2' WHERE id = $1",
          [id],
        );
        const lateReplay = await post(id, caller.accessToken, key).send(input).expect(201);
        expectContractResponse(createOperation, lateReplay);
        expect(lateReplay.body.data).toEqual(created.body.data);
        await database.query(
          "UPDATE public.organization_members SET status = 'suspended' WHERE organization_id = $1 AND user_id = $2",
          [caller.org, caller.user.id],
        );
        expectContractResponse(
          createOperation,
          await post(id, caller.accessToken, key).send(input).expect(404),
        );
      });

      test('serializes competing organizations and scopes the same key to each principal', async () => {
        const first = await investor();
        const second = await investor();
        const id = await seedOpportunity({ targetAmount: '1001.0010' });
        const key = randomUUID();
        const responses = await Promise.all([
          post(id, first.accessToken, key).send(payload(first.org, '0.7500')),
          post(id, second.accessToken, key).send(payload(second.org, '0.7500')),
        ]);
        expect(responses.map(({ status }) => status).sort()).toEqual([201, 409]);
        responses.forEach((response) => expectContractResponse(createOperation, response));
        expect(await capacity(id)).toEqual({ committed_amount: '1000.7510', status: 'published' });
        const rejected = responses[0]?.status === 409 ? first : second;
        expectContractResponse(
          createOperation,
          await post(id, rejected.accessToken, key)
            .send(payload(rejected.org, '0.2500'))
            .expect(201),
        );
        expect(await capacity(id)).toEqual({
          committed_amount: '1001.0010',
          status: 'fully_committed',
        });
      });

      test('rolls back the instruction, acknowledgement, capacity, and replay when audit fails', async () => {
        const caller = await investor();
        const id = await seedOpportunity({ targetAmount: '1001.0011' });
        const key = randomUUID();
        const input = payload(caller.org);
        await database.query(
          `ALTER TABLE public.identity_audit_events ADD CONSTRAINT test_commitment_audit_rollback
           CHECK (request_id <> 's6-commitment-rollback-request') NOT VALID`,
        );
        try {
          expectContractResponse(
            createOperation,
            await post(id, caller.accessToken, key)
              .set('X-Request-Id', 's6-commitment-rollback-request')
              .send(input)
              .expect(500),
          );
          expect(await capacity(id)).toEqual({
            committed_amount: '1000.0010',
            status: 'published',
          });
          const commitments = await database.query(
            'SELECT id FROM public.investment_commitments WHERE opportunity_id = $1',
            [id],
          );
          const replays = await database.query(
            'SELECT commitment_id FROM public.investment_commitment_idempotency WHERE user_id = $1',
            [caller.user.id],
          );
          expect(commitments.rows).toEqual([]);
          expect(replays.rows).toEqual([]);
        } finally {
          await database.query(
            'ALTER TABLE public.identity_audit_events DROP CONSTRAINT test_commitment_audit_rollback',
          );
        }
        expectContractResponse(
          createOperation,
          await post(id, caller.accessToken, key).send(input).expect(201),
        );
        expect(await capacity(id)).toEqual({
          committed_amount: '1001.0011',
          status: 'fully_committed',
        });
      });

      test('uses the existing access-session rate limit', async () => {
        const id = randomUUID();
        for (let attempt = 0; attempt < accessSessionAttemptsPerSource; attempt++) {
          await request(marketplaceApp.getHttpServer()).post(createPath(id)).expect(401);
        }
        expectContractResponse(
          createOperation,
          await request(marketplaceApp.getHttpServer()).post(createPath(id)).expect(429),
        );
      });
    });

    async function seedCommitment(
      owner: { user: { id: string }; org: string },
      {
        id = randomUUID(),
        createdAt = '2026-01-01T12:00:00.000123Z',
        opportunityId,
      }: { id?: string; createdAt?: string; opportunityId?: string } = {},
    ) {
      const opportunity = opportunityId ?? (await seedOpportunity());
      await database.query(
        `INSERT INTO public.investment_commitments
           (id, opportunity_id, investor_organization_id, amount, currency, status,
            acknowledged_disclosure_version, actor_user_id, request_id, created_at)
         VALUES ($1, $2, $3, '9007199254740993.0123', 'NGN', 'initiated', 'v1', $4, $5, $6)`,
        [id, opportunity, owner.org, owner.user.id, randomUUID(), createdAt],
      );
      return {
        id,
        opportunityId: opportunity,
        investorOrganizationId: owner.org,
        amount: '9007199254740993.0123',
        currency: 'NGN',
        status: 'initiated',
        transactionId: null,
        createdAt,
      };
    }

    test('does not project bids, commitments, or audit events into transaction history', async () => {
      const owner = await investor();
      const vendor = await seedOrg(owner.user.id);
      const invoiceId = await seedInvoice(vendor, { status: 'listed' });
      await seedBid(invoiceId, owner.org, 'submitted', new Date().toISOString());
      const opportunity = await seedOpportunity();
      await auth(
        request(marketplaceApp.getHttpServer()).post(`${path}/${opportunity}/commitments`),
        owner.accessToken,
      )
        .set('Idempotency-Key', randomUUID())
        .send({
          investorOrganizationId: owner.org,
          amount: '1.0000',
          currency: 'NGN',
          acknowledgedDisclosureVersion: 'v1',
        })
        .expect(201);
      const response = await auth(
        request(marketplaceApp.getHttpServer()).get('/api/v1/transactions'),
        owner.accessToken,
      ).expect(200);
      expectContractResponse('listTransactions', response);
      expect(response.body.data).toEqual({
        transactions: [],
        page: { hasMore: false, nextCursor: null },
      });
    });

    describe('listInvestmentCommitments', () => {
      const listOperation = 'listInvestmentCommitments';
      const commitmentsPath = '/api/v1/investment-commitments';

      function history(credential?: string) {
        const call = request(marketplaceApp.getHttpServer()).get(commitmentsPath);
        return credential === undefined ? call : auth(call, credential);
      }

      test('returns organization-wide history for all five roles, including colleague instructions after opportunity closure', async () => {
        const owner = await investor();
        const secondOwner = await investor();
        const outsider = await investor();
        const second = await seedCommitment(secondOwner);
        await seedCommitment(outsider);
        const opportunityId = await seedOpportunity();
        const created = await auth(
          request(marketplaceApp.getHttpServer()).post(`${path}/${opportunityId}/commitments`),
          owner.accessToken,
        )
          .set('Idempotency-Key', randomUUID())
          .send({
            investorOrganizationId: owner.org,
            amount: '1.2345',
            currency: 'NGN',
            acknowledgedDisclosureVersion: 'v1',
          })
          .expect(201);
        await database.query(
          "UPDATE public.investment_opportunities SET status = 'closed', closes_at = statement_timestamp() WHERE id = $1",
          [opportunityId],
        );
        const first = {
          ...created.body.data,
          createdAt: created.body.data.createdAt.replace('Z', '000Z'),
        };
        for (const role of ['owner', 'admin', 'finance', 'member', 'viewer']) {
          const reader = role === 'owner' ? owner : await registerAndLogin(`s6-history-${role}`);
          if (role !== 'owner') await seedOrgMember(owner.org, reader.user.id, role);
          if (role === 'viewer') await seedOrgMember(secondOwner.org, reader.user.id, 'viewer');
          const requestId = randomUUID();
          const response = await history(reader.accessToken)
            .set('X-Request-Id', requestId)
            .expect('X-Request-Id', requestId)
            .expect(200);
          expectContractResponse(listOperation, response);
          expect(response.body).toEqual({
            success: true,
            data: {
              commitments: role === 'viewer' ? [first, second] : [first],
              page: { hasMore: false, nextCursor: null },
            },
            meta: { requestId },
          });
        }
      });

      test('distinguishes unauthorized, ineligible, and eligible empty results without exposing other commitments', async () => {
        for (const credential of [undefined, 'not-a-token', token()]) {
          expectContractResponse(
            listOperation,
            await history(credential).expect('WWW-Authenticate', 'Bearer').expect(401),
          );
        }
        const reader = await registerAndLogin('s6-history-ineligible');
        await seedCommitment(await investor());
        const vendorOrg = await seedOrg(reader.user.id);
        await seedCommitment({ user: reader.user, org: vendorOrg });
        const inactive = await investor();
        await seedCommitment(inactive);
        await seedOrgMember(inactive.org, reader.user.id, 'finance');
        await database.query("UPDATE public.organizations SET status = 'suspended' WHERE id = $1", [
          inactive.org,
        ]);
        const former = await investor();
        await seedCommitment(former);
        await seedOrgMember(former.org, reader.user.id, 'admin');
        await database.query(
          "UPDATE public.organization_members SET status = 'suspended' WHERE organization_id = $1 AND user_id = $2",
          [former.org, reader.user.id],
        );
        expectContractResponse(listOperation, await history(reader.accessToken).expect(403));

        await seedOrg(reader.user.id, 'investor');
        const empty = await history(reader.accessToken).expect(200);
        expectContractResponse(listOperation, empty);
        expect(empty.body.data).toEqual({
          commitments: [],
          page: { hasMore: false, nextCursor: null },
        });
        await database.query(
          "UPDATE public.identity_users SET status = 'suspended' WHERE id = $1",
          [reader.user.id],
        );
        expectContractResponse(listOperation, await history(reader.accessToken).expect(403));
      });

      test('accepts cursor and limit only and enforces the default and maximum page sizes', async () => {
        const owner = await investor();
        const ids = Array.from({ length: 101 }, () => randomUUID());
        await database.query(
          `INSERT INTO public.investment_opportunities
             (id, title, source_type, source_resource_id, target_amount, committed_amount, currency,
              disclosure_version, status, closes_at)
           SELECT id, 'Test opportunity', 'invoice_discounting', id, 1, 1, 'NGN',
                  'v1', 'closed', statement_timestamp()
           FROM unnest($1::uuid[]) AS fixture(id)`,
          [ids],
        );
        fixtureIds.push(...ids);
        await database.query(
          `INSERT INTO public.investment_commitments
             (id, opportunity_id, investor_organization_id, amount, currency, status,
              acknowledged_disclosure_version, actor_user_id, request_id, created_at)
           SELECT id, id, $2, 1, 'NGN', 'initiated', 'v1', $3, id::text, statement_timestamp()
           FROM unnest($1::uuid[]) AS fixture(id)`,
          [ids, owner.org, owner.user.id],
        );
        for (const query of [
          'limit=0',
          'limit=101',
          'limit=1.2',
          'limit=1&limit=2',
          'limit=',
          'cursor=',
          'status=initiated',
          'opportunityId=anything',
          'investorOrganizationId=anything',
        ]) {
          expectContractResponse(
            listOperation,
            await history(owner.accessToken).query(query).expect(400),
          );
        }
        for (const limit of [undefined, 1, 100]) {
          const call = history(owner.accessToken);
          if (limit !== undefined) call.query({ limit });
          const response = await call.expect(200);
          expectContractResponse(listOperation, response);
          expect(response.body.data.commitments).toHaveLength(limit ?? 20);
          expect(response.body.data.page).toEqual({
            hasMore: true,
            nextCursor: expect.any(String),
          });
        }
      });

      test('orders by exact database timestamp and UUID and rejects tampered or cross-scope cursors', async () => {
        const owner = await investor();
        const other = await investor();
        const earlier = '2026-01-01T12:00:00.000123Z';
        const later = '2026-01-01T12:00:00.000124Z';
        const olderLow = await seedCommitment(owner, {
          id: '10000000-0000-4000-8000-000000000001',
          createdAt: earlier,
        });
        const olderHigh = await seedCommitment(owner, {
          id: 'f0000000-0000-4000-8000-000000000001',
          createdAt: earlier,
        });
        const newest = await seedCommitment(owner, {
          id: '00000000-0000-4000-8000-000000000001',
          createdAt: later,
        });
        const first = await history(owner.accessToken).query({ limit: 1 }).expect(200);
        expectContractResponse(listOperation, first);
        expect(first.body.data.commitments).toEqual([newest]);
        const cursor: string = first.body.data.page.nextCursor;
        const tampered = (cursor[0] === 'A' ? 'B' : 'A') + cursor.slice(1);
        const marketplace = await list(owner.accessToken).query({ limit: 1 }).expect(200);
        for (const invalid of ['bad-cursor', tampered, marketplace.body.data.page.nextCursor]) {
          expectContractResponse(
            listOperation,
            await history(owner.accessToken).query({ cursor: invalid }).expect(400),
          );
        }
        expectContractResponse(
          listOperation,
          await history(other.accessToken).query({ cursor }).expect(400),
        );

        const middle = await history(owner.accessToken).query({ limit: 1, cursor }).expect(200);
        expectContractResponse(listOperation, middle);
        expect(middle.body.data.commitments).toEqual([olderHigh]);
        const final = await history(owner.accessToken)
          .query({ limit: 2, cursor: middle.body.data.page.nextCursor })
          .expect(200);
        expectContractResponse(listOperation, final);
        expect(final.body.data).toEqual({
          commitments: [olderLow],
          page: { hasMore: false, nextCursor: null },
        });
      });

      test('rechecks tenant visibility after a membership changes between pages', async () => {
        const owner = await investor();
        const otherOwner = await investor();
        await seedOrgMember(otherOwner.org, owner.user.id, 'member');
        const retained = await seedCommitment(owner, { createdAt: '2026-01-01T12:00:00.000120Z' });
        await seedCommitment(otherOwner, { createdAt: '2026-01-01T12:00:00.000121Z' });
        const newest = await seedCommitment(owner, { createdAt: '2026-01-01T12:00:00.000122Z' });
        const first = await history(owner.accessToken).query({ limit: 1 }).expect(200);
        expectContractResponse(listOperation, first);
        expect(first.body.data.commitments).toEqual([newest]);
        const cursor: string = first.body.data.page.nextCursor;
        await database.query(
          "UPDATE public.organization_members SET status = 'suspended' WHERE organization_id = $1 AND user_id = $2",
          [otherOwner.org, owner.user.id],
        );
        const second = await history(owner.accessToken).query({ cursor }).expect(200);
        expectContractResponse(listOperation, second);
        expect(second.body.data).toEqual({
          commitments: [retained],
          page: { hasMore: false, nextCursor: null },
        });
        await database.query("UPDATE public.organizations SET status = 'suspended' WHERE id = $1", [
          owner.org,
        ]);
        expectContractResponse(
          listOperation,
          await history(owner.accessToken).query({ cursor }).expect(403),
        );
      });

      test('uses the documented error envelope when the history store fails', async () => {
        const reader = await investor();
        const failure = jest
          .spyOn(marketplaceApp.get(DatabaseService), 'listInvestmentCommitments')
          .mockRejectedValueOnce(new Error('hidden storage failure'));
        try {
          expectContractResponse(listOperation, await history(reader.accessToken).expect(500));
        } finally {
          failure.mockRestore();
        }
      });

      test('enforces the existing access-session request limit', async () => {
        for (let attempt = 0; attempt < accessSessionAttemptsPerSource; attempt++) {
          await history().expect(401);
        }
        expectContractResponse(listOperation, await history().expect(429));
      });
    });

    describe('getInvestmentCommitment', () => {
      const operation = 'getInvestmentCommitment';

      function detail(id: string, credential?: string) {
        const call = request(marketplaceApp.getHttpServer()).get(
          `/api/v1/investment-commitments/${id}`,
        );
        return credential === undefined ? call : auth(call, credential);
      }

      test('returns the contracted details and null transaction reference for all five roles after opportunity closure', async () => {
        const owner = await investor();
        const opportunityId = await seedOpportunity({
          status: 'closed',
          closesAt: '2026-01-01T12:00:00Z',
        });
        const commitment = await seedCommitment(owner, { opportunityId });
        for (const role of ['owner', 'admin', 'finance', 'member', 'viewer']) {
          const reader = role === 'owner' ? owner : await registerAndLogin(`s6-detail-${role}`);
          if (role !== 'owner') await seedOrgMember(owner.org, reader.user.id, role);
          const requestId = randomUUID();
          const reply = await detail(commitment.id, reader.accessToken)
            .set('X-Request-Id', requestId)
            .expect('X-Request-Id', requestId)
            .expect(200);
          expectContractResponse(operation, reply);
          expect(reply.body).toEqual({ success: true, data: commitment, meta: { requestId } });
        }
      });

      test('validates the commitment ID, bearer session, and account state', async () => {
        const owner = await investor();
        const commitment = await seedCommitment(owner);
        expectContractResponse(operation, await detail('invalid', owner.accessToken).expect(400));
        for (const credential of [undefined, 'invalid', token()]) {
          expectContractResponse(
            operation,
            await detail(commitment.id, credential)
              .expect('WWW-Authenticate', 'Bearer')
              .expect(401),
          );
        }
        await database.query(
          "UPDATE public.identity_users SET status = 'suspended' WHERE id = $1",
          [owner.user.id],
        );
        expectContractResponse(
          operation,
          await detail(commitment.id, owner.accessToken).expect(403),
        );
      });

      test('conceals unknown and foreign commitments and rechecks membership on each request', async () => {
        const owner = await investor();
        const reader = await investor();
        const commitment = await seedCommitment(owner);
        const requestId = randomUUID();
        const missing = await detail(randomUUID(), reader.accessToken)
          .set('X-Request-Id', requestId)
          .expect(404);
        const foreign = await detail(commitment.id, reader.accessToken)
          .set('X-Request-Id', requestId)
          .expect(404);
        expect(foreign.body).toEqual(missing.body);
        expectContractResponse(operation, foreign);
        await seedOrgMember(owner.org, reader.user.id, 'viewer');
        expectContractResponse(
          operation,
          await detail(commitment.id, reader.accessToken).expect(200),
        );
        await database.query(
          "UPDATE public.organization_members SET status = 'suspended' WHERE organization_id = $1 AND user_id = $2",
          [owner.org, reader.user.id],
        );
        const suspended = await detail(commitment.id, reader.accessToken)
          .set('X-Request-Id', requestId)
          .expect(404);
        expect(suspended.body).toEqual(missing.body);
        await database.query(
          'DELETE FROM public.organization_members WHERE organization_id = $1 AND user_id = $2',
          [owner.org, reader.user.id],
        );
        const revoked = await detail(commitment.id, reader.accessToken)
          .set('X-Request-Id', requestId)
          .expect(404);
        expect(revoked.body).toEqual(missing.body);
      });

      test('forbids active members of inactive or non-investor owning organizations', async () => {
        const owner = await investor();
        const commitment = await seedCommitment(owner);
        const vendorOrg = await seedOrg(owner.user.id);
        const vendorCommitment = await seedCommitment({ user: owner.user, org: vendorOrg });
        await database.query("UPDATE public.organizations SET status = 'suspended' WHERE id = $1", [
          owner.org,
        ]);
        for (const id of [commitment.id, vendorCommitment.id]) {
          expectContractResponse(operation, await detail(id, owner.accessToken).expect(403));
        }
      });

      test('returns the documented storage error envelope and enforces the read rate limit', async () => {
        const owner = await investor();
        const id = randomUUID();
        const failure = jest
          .spyOn(marketplaceApp.get(DatabaseService), 'getInvestmentCommitment')
          .mockRejectedValueOnce(new Error('hidden storage failure'));
        try {
          expectContractResponse(operation, await detail(id, owner.accessToken).expect(500));
        } finally {
          failure.mockRestore();
        }
        for (let attempt = 1; attempt < accessSessionAttemptsPerSource; attempt++) {
          await detail(id).expect(401);
        }
        expectContractResponse(operation, await detail(id).expect(429));
      });
    });
  });

  describe('listTransactions', () => {
    const operation = 'listTransactions';
    const statuses = [
      'pending',
      'processing',
      'succeeded',
      'failed',
      'reversed',
      'requires_action',
    ];
    const fixtureIds: string[] = [];
    const timestamp = '2026-01-01T12:00:00.000123Z';
    let transactionsApp: INestApplication;

    beforeEach(async () => {
      transactionsApp = await startApi(testDatabaseUrl, 'test');
    });

    afterEach(async () => {
      await transactionsApp?.close();
      await database.query('DELETE FROM public.financial_transactions WHERE id = ANY($1)', [
        fixtureIds.splice(0),
      ]);
    });

    function list(credential?: string) {
      const call = request(transactionsApp.getHttpServer()).get('/api/v1/transactions');
      return credential === undefined ? call : auth(call, credential);
    }

    async function seedTransactions(
      organizationId: string,
      records: Array<{ id?: string; status?: string; createdAt?: string }>,
    ) {
      const rows = records.map(
        ({ id = randomUUID(), status = 'pending', createdAt = timestamp }) => ({
          id,
          type: 'funding',
          status,
          amount: '9007199254740993.0123',
          currency: 'NGN',
          reference: `test-${id}`,
          createdAt,
          completedAt: status === 'succeeded' ? '2026-01-01T12:00:01.000124Z' : null,
        }),
      );
      await database.query(
        `INSERT INTO public.financial_transactions
          (organization_id, id, type, status, amount, currency, reference, created_at, completed_at)
         SELECT $1, id, type, status, amount, currency, reference, "createdAt", "completedAt"
         FROM jsonb_to_recordset($2::jsonb) AS row(
           id uuid, type text, status text, amount numeric, currency text, reference text,
           "createdAt" timestamptz, "completedAt" timestamptz
         )`,
        [organizationId, JSON.stringify(rows)],
      );
      fixtureIds.push(...rows.map(({ id }) => id));
      return rows;
    }

    test('lists only eligible vendor and investor histories for owners, admins, and finance members', async () => {
      const vendorOwner = await registerAndLogin('s6-transaction-vendor');
      const investorOwner = await registerAndLogin('s6-transaction-investor');
      const vendor = await seedOrg(vendorOwner.user.id);
      const investor = await seedOrg(investorOwner.user.id, 'investor');
      const vendorRows = await seedTransactions(
        vendor,
        statuses.map((status) => ({ status })),
      );
      const investorRows = await seedTransactions(investor, [{}]);

      const admin = await registerAndLogin('s6-transaction-admin');
      const finance = await registerAndLogin('s6-transaction-finance');
      for (const [actor, role] of [
        [admin, 'admin'],
        [finance, 'finance'],
      ] as const) {
        await seedOrgMember(vendor, actor.user.id, role);
        await seedOrgMember(investor, actor.user.id, role);
      }
      for (const [actor, expected] of [
        [vendorOwner, vendorRows],
        [investorOwner, investorRows],
        [admin, [...vendorRows, ...investorRows]],
        [finance, [...vendorRows, ...investorRows]],
      ] as const) {
        const requestId = randomUUID();
        const response = await list(actor.accessToken)
          .set('X-Request-Id', requestId)
          .expect('X-Request-Id', requestId)
          .expect(200);
        expectContractResponse(operation, response);
        expect(response.body).toEqual({
          success: true,
          data: {
            transactions: [...expected].sort((a, b) => b.id.localeCompare(a.id)),
            page: { hasMore: false, nextCursor: null },
          },
          meta: { requestId },
        });
      }
    });

    test('rejects unauthorized calls and excludes suspended memberships and ineligible roles and organizations', async () => {
      for (const credential of [undefined, 'invalid', token()]) {
        expectContractResponse(
          operation,
          await list(credential).expect('WWW-Authenticate', 'Bearer').expect(401),
        );
      }
      const owner = await registerAndLogin('s6-transaction-owner');
      const reader = await registerAndLogin('s6-transaction-reader');
      for (const role of ['member', 'viewer', 'finance']) {
        const org = await seedOrg(owner.user.id, 'investor');
        await seedOrgMember(org, reader.user.id, role);
        await seedTransactions(org, [{}]);
        if (role === 'finance') {
          await database.query(
            "UPDATE public.organization_members SET status = 'suspended' WHERE organization_id = $1 AND user_id = $2",
            [org, reader.user.id],
          );
        }
      }
      const corporate = await seedOrg(reader.user.id, 'corporate');
      const suspended = await seedOrg(reader.user.id, 'investor');
      await seedTransactions(corporate, [{}]);
      await seedTransactions(suspended, [{}]);
      await database.query("UPDATE public.organizations SET status = 'suspended' WHERE id = $1", [
        suspended,
      ]);
      expectContractResponse(operation, await list(reader.accessToken).expect(403));

      const vendor = await seedOrg(reader.user.id);
      const rows = await seedTransactions(vendor, [{}]);
      const reply = await list(reader.accessToken).expect(200);
      expectContractResponse(operation, reply);
      expect(reply.body.data.transactions).toEqual(rows);
      await database.query("UPDATE public.identity_users SET status = 'suspended' WHERE id = $1", [
        reader.user.id,
      ]);
      expectContractResponse(operation, await list(reader.accessToken).expect(403));
    });

    test('filters exact contract statuses and validates supported parameters and limits', async () => {
      const owner = await registerAndLogin('s6-transaction-filters');
      const org = await seedOrg(owner.user.id);
      const rows = await seedTransactions(org, [
        ...statuses.map((status) => ({ status })),
        ...Array.from({ length: 100 }, () => ({ status: 'pending' })),
      ]);
      for (const status of statuses) {
        const response = await list(owner.accessToken).query({ status, limit: 100 }).expect(200);
        expectContractResponse(operation, response);
        const matches = rows
          .filter((row) => row.status === status)
          .sort((a, b) => b.id.localeCompare(a.id));
        expect(response.body.data.transactions).toEqual(matches.slice(0, 100));
      }
      const defaultPage = await list(owner.accessToken).expect(200);
      expectContractResponse(operation, defaultPage);
      expect(defaultPage.body.data.transactions).toHaveLength(20);
      for (const query of [
        'status=',
        'status=Pending',
        'status=initiated',
        'status=pending&status=pending',
        'cursor=',
        'cursor=a&cursor=b',
        'limit=0',
        'limit=101',
        'limit=1.5',
        'limit=1&limit=1',
        'organizationId=example',
        'type=funding',
      ]) {
        expectContractResponse(operation, await list(owner.accessToken).query(query).expect(400));
      }
    });

    test('paginates by full timestamp and UUID and rejects cursors outside their scope', async () => {
      const owner = await registerAndLogin('s6-transaction-pages');
      const other = await registerAndLogin('s6-transaction-other');
      const org = await seedOrg(owner.user.id, 'investor');
      await seedOrgMember(org, other.user.id, 'finance');
      const [oldLow, oldHigh, newest] = await seedTransactions(org, [
        { id: '10000000-0000-4000-8000-000000000001' },
        { id: 'f0000000-0000-4000-8000-000000000001' },
        { id: '00000000-0000-4000-8000-000000000001', createdAt: '2026-01-01T12:00:00.000124Z' },
      ]);

      const first = await list(owner.accessToken)
        .query({ status: 'pending', limit: 1 })
        .expect(200);
      expectContractResponse(operation, first);
      expect(first.body.data.transactions).toEqual([newest]);
      expect(first.body.data.page.hasMore).toBe(true);
      const cursor: string = first.body.data.page.nextCursor;
      const tampered = (cursor[0] === 'A' ? 'B' : 'A') + cursor.slice(1);
      for (const query of [
        { cursor, status: 'failed' },
        { cursor },
        { cursor: tampered, status: 'pending' },
      ]) {
        expectContractResponse(operation, await list(owner.accessToken).query(query).expect(400));
      }
      expectContractResponse(
        operation,
        await list(other.accessToken).query({ cursor, status: 'pending' }).expect(400),
      );
      const crossOperation = await auth(
        request(transactionsApp.getHttpServer()).get('/api/v1/investment-commitments'),
        owner.accessToken,
      )
        .query({ cursor })
        .expect(400);
      expectContractResponse('listInvestmentCommitments', crossOperation);

      const middle = await list(owner.accessToken)
        .query({ status: 'pending', cursor, limit: 1 })
        .expect(200);
      expectContractResponse(operation, middle);
      expect(middle.body.data.transactions).toEqual([oldHigh]);
      const final = await list(owner.accessToken)
        .query({
          status: 'pending',
          cursor: middle.body.data.page.nextCursor,
        })
        .expect(200);
      expectContractResponse(operation, final);
      expect(final.body.data).toEqual({
        transactions: [oldLow],
        page: { hasMore: false, nextCursor: null },
      });
    });

    test('rechecks the owning tenant on each page', async () => {
      const owner = await registerAndLogin('s6-transaction-retained');
      const other = await registerAndLogin('s6-transaction-revoked');
      const vendor = await seedOrg(owner.user.id);
      const investor = await seedOrg(other.user.id, 'investor');
      await seedOrgMember(investor, owner.user.id, 'finance');
      const retained = await seedTransactions(vendor, [{}]);
      const [latest] = await seedTransactions(investor, [
        { createdAt: '2026-01-01T12:00:00.000125Z' },
        { createdAt: '2026-01-01T12:00:00.000124Z' },
      ]);
      const first = await list(owner.accessToken).query({ limit: 1 }).expect(200);
      expectContractResponse(operation, first);
      expect(first.body.data.transactions).toEqual([latest]);
      const cursor: string = first.body.data.page.nextCursor;
      await database.query(
        'DELETE FROM public.organization_members WHERE organization_id = $1 AND user_id = $2',
        [investor, owner.user.id],
      );
      const second = await list(owner.accessToken).query({ cursor }).expect(200);
      expectContractResponse(operation, second);
      expect(second.body.data).toEqual({
        transactions: retained,
        page: { hasMore: false, nextCursor: null },
      });
      await database.query("UPDATE public.organizations SET status = 'suspended' WHERE id = $1", [
        vendor,
      ]);
      expectContractResponse(
        operation,
        await list(owner.accessToken).query({ cursor }).expect(403),
      );
    });

    test('returns the documented storage error and applies the existing request limit', async () => {
      const owner = await registerAndLogin('s6-transaction-limit');
      const failure = jest
        .spyOn(transactionsApp.get(DatabaseService), 'listTransactions')
        .mockRejectedValueOnce(new Error('hidden storage failure'));
      try {
        expectContractResponse(operation, await list(owner.accessToken).expect(500));
      } finally {
        failure.mockRestore();
      }
      for (let attempt = 1; attempt < accessSessionAttemptsPerSource; attempt++) {
        await list().expect(401);
      }
      expectContractResponse(operation, await list().expect(429));
    });
  });

  describe('withdrawBid', () => {
    let withdrawalApp: INestApplication;

    beforeEach(async () => {
      withdrawalApp = await startApi(testDatabaseUrl, 'test');
    });

    afterEach(async () => {
      await withdrawalApp?.close();
    });

    const path = (bidId: string) => `/api/v1/bids/${bidId}/withdraw`;
    const withdraw = (bidId: string, accessToken: string) =>
      auth(request(withdrawalApp.getHttpServer()).post(path(bidId)), accessToken);
    const timestamp = '2026-01-01T00:00:00Z';

    async function fixture(invoiceStatus = 'listed', bidStatus = 'submitted') {
      const vendor = await registerAndLogin('s5-withdraw-vendor');
      const investor = await registerAndLogin('s5-withdraw-investor');
      const vendorOrg = await seedOrg(vendor.user.id);
      const investorOrg = await seedOrg(investor.user.id, 'investor');
      const invoiceId = await seedInvoice(vendorOrg, { status: invoiceStatus });
      const bidId = await seedBid(invoiceId, investorOrg, bidStatus, timestamp);
      return { vendor, investor, investorOrg, invoiceId, bidId };
    }

    test('withdraws on eligible invoices, reauthorizes retries, and audits each transition once', async () => {
      for (const state of ['listed', 'partially_funded']) {
        const { investor, invoiceId, bidId, investorOrg } = await fixture(state);
        const requestId = randomUUID();
        const first = await withdraw(bidId, investor.accessToken)
          .set('X-Request-Id', requestId)
          .expect(200);
        expectContractResponse('withdrawBid', first);
        expect(first.body.meta.requestId).toBe(requestId);
        expect(first.body.data).toMatchObject({
          id: bidId,
          invoiceId,
          investorOrganizationId: investorOrg,
          status: 'withdrawn',
        });

        await database.query("UPDATE public.invoices SET status = 'funded' WHERE id = $1", [
          invoiceId,
        ]);
        const retry = await withdraw(bidId, investor.accessToken).expect(200);
        expectContractResponse('withdrawBid', retry);
        expect(retry.body.data).toEqual(first.body.data);
        const audit = await database.query(
          'SELECT request_id FROM public.identity_audit_events WHERE actor_user_id = $1 AND action = $2',
          [investor.user.id, 'invoice.bid_withdrawn'],
        );
        expect(audit.rows).toEqual([{ request_id: requestId }]);

        await database.query(
          "UPDATE public.organization_members SET status = 'suspended' WHERE user_id = $1 AND organization_id = $2",
          [investor.user.id, investorOrg],
        );
        expectContractResponse(
          'withdrawBid',
          await withdraw(bidId, investor.accessToken).expect(404),
        );
      }
    });

    test('returns the approved errors for tenant membership, account state, and request validation', async () => {
      const { vendor, investor, investorOrg, bidId } = await fixture();
      const viewer = await registerAndLogin('s5-withdraw-viewer');
      const outsider = await registerAndLogin('s5-withdraw-outsider');
      await seedOrgMember(investorOrg, viewer.user.id, 'viewer');
      await seedOrg(outsider.user.id, 'investor');
      for (const [id, caller, status] of [
        [bidId, vendor, 403],
        [bidId, viewer, 403],
        [bidId, outsider, 404],
        [randomUUID(), investor, 404],
        ['invalid-uuid', investor, 400],
      ] as const) {
        expectContractResponse(
          'withdrawBid',
          await withdraw(id, caller.accessToken).expect(status),
        );
      }

      await database.query("UPDATE public.organizations SET status = 'suspended' WHERE id = $1", [
        investorOrg,
      ]);
      expectContractResponse(
        'withdrawBid',
        await withdraw(bidId, investor.accessToken).expect(403),
      );
      const unsigned = await request(withdrawalApp.getHttpServer()).post(path(bidId)).expect(401);
      const invalid = await withdraw(bidId, token()).expect(401);
      for (const response of [unsigned, invalid]) {
        expectContractResponse('withdrawBid', response);
        expect(response.headers['www-authenticate']).toBe('Bearer');
      }
    });

    test('returns conflicts for a new withdrawal after the cutoff or a terminal bid', async () => {
      for (const [invoiceState, bidState] of [
        ['funded', 'submitted'],
        ['listed', 'accepted'],
        ['listed', 'rejected'],
        ['listed', 'expired'],
      ] as const) {
        const { investor, bidId } = await fixture(invoiceState, bidState);
        expectContractResponse(
          'withdrawBid',
          await withdraw(bidId, investor.accessToken).expect(409),
        );
        const persisted = await database.query(
          'SELECT status FROM public.invoice_bids WHERE id = $1',
          [bidId],
        );
        expect(persisted.rows).toEqual([{ status: bidState }]);
      }
    });

    test('uses the accepted status when acceptance commits before a waiting withdrawal', async () => {
      const { investor, bidId } = await fixture();
      const writer = await database.connect();
      try {
        await writer.query('BEGIN');
        const session = await writer.query<{ pid: number }>('SELECT pg_backend_pid() AS pid');
        await writer.query("UPDATE public.invoice_bids SET status = 'accepted' WHERE id = $1", [
          bidId,
        ]);
        const response = withdraw(bidId, investor.accessToken).then((result) => result);
        let waited = false;
        for (let attempt = 0; attempt < 100; attempt++) {
          const blocked = await database.query(
            'SELECT 1 FROM pg_stat_activity WHERE $1 = ANY(pg_blocking_pids(pid))',
            [session.rows[0]!.pid],
          );
          if (blocked.rows.length > 0) {
            waited = true;
            break;
          }
          await new Promise((resolve) => setTimeout(resolve, 10));
        }
        await writer.query('COMMIT');
        const result = await response;
        expect(waited).toBe(true);
        expect(result.status).toBe(409);
        expectContractResponse('withdrawBid', result);
      } finally {
        await writer.query('ROLLBACK');
        writer.release();
      }
    });

    test('serializes concurrent withdrawals by different members and rolls back a failed audit', async () => {
      const { investor, investorOrg, bidId } = await fixture();
      const finance = await registerAndLogin('s5-withdraw-finance');
      await seedOrgMember(investorOrg, finance.user.id, 'finance');
      await database.query(
        `ALTER TABLE public.identity_audit_events ADD CONSTRAINT test_withdraw_audit_rollback
         CHECK (request_id <> 's5-withdraw-rollback') NOT VALID`,
      );
      try {
        const failed = await withdraw(bidId, investor.accessToken)
          .set('X-Request-Id', 's5-withdraw-rollback')
          .expect(500);
        expectContractResponse('withdrawBid', failed);
        const persisted = await database.query(
          'SELECT status FROM public.invoice_bids WHERE id = $1',
          [bidId],
        );
        expect(persisted.rows).toEqual([{ status: 'submitted' }]);
      } finally {
        await database.query(
          'ALTER TABLE public.identity_audit_events DROP CONSTRAINT test_withdraw_audit_rollback',
        );
      }

      const ids = [randomUUID(), randomUUID()];
      const [first, second] = await Promise.all([
        withdraw(bidId, investor.accessToken).set('X-Request-Id', ids[0]!).expect(200),
        withdraw(bidId, finance.accessToken).set('X-Request-Id', ids[1]!).expect(200),
      ]);
      expectContractResponse('withdrawBid', first);
      expectContractResponse('withdrawBid', second);
      expect(first.body.data.status).toBe('withdrawn');
      expect(second.body.data).toEqual(first.body.data);
      const audit = await database.query(
        'SELECT request_id FROM public.identity_audit_events WHERE request_id = ANY($1) AND action = $2',
        [ids, 'invoice.bid_withdrawn'],
      );
      expect(audit.rows).toHaveLength(1);
    });

    test('uses the existing session rate limit', async () => {
      const bidId = randomUUID();
      for (let attempt = 0; attempt < accessSessionAttemptsPerSource; attempt++) {
        await request(withdrawalApp.getHttpServer()).post(path(bidId)).expect(401);
      }
      expectContractResponse(
        'withdrawBid',
        await request(withdrawalApp.getHttpServer()).post(path(bidId)).expect(429),
      );
    });
  });

  describe('getBid', () => {
    let detailApp: INestApplication;

    beforeEach(async () => {
      detailApp = await startApi(testDatabaseUrl, 'test');
    });

    afterEach(async () => {
      await detailApp?.close();
    });

    const path = (bidId: string) => `/api/v1/bids/${bidId}`;
    const detail = (bidId: string, accessToken: string) =>
      auth(request(detailApp.getHttpServer()).get(path(bidId)), accessToken);

    test('returns the current bid only to active members of either owning organization', async () => {
      const vendor = await registerAndLogin('s4-detail-vendor');
      const investor = await registerAndLogin('s4-detail-investor');
      const vendorViewer = await registerAndLogin('s4-detail-vendor-viewer');
      const investorViewer = await registerAndLogin('s4-detail-investor-viewer');
      const unrelatedInvestor = await registerAndLogin('s4-detail-unrelated');
      const vendorOrg = await seedOrg(vendor.user.id);
      const investorOrg = await seedOrg(investor.user.id, 'investor');
      await seedOrg(unrelatedInvestor.user.id, 'investor');
      await seedOrgMember(vendorOrg, vendorViewer.user.id, 'viewer');
      await seedOrgMember(investorOrg, investorViewer.user.id, 'viewer');
      const invoiceId = await seedInvoice(vendorOrg, { status: 'funded' });
      const timestamp = '2026-01-02T00:00:00.000Z';
      const bidId = await seedBid(invoiceId, investorOrg, 'accepted', timestamp);
      await database.query(
        "UPDATE public.invoice_bids SET maturity_date = '2026-02-01' WHERE id = $1",
        [bidId],
      );

      for (const member of [vendorViewer, investorViewer]) {
        const result = await detail(bidId, member.accessToken)
          .set('X-Request-Id', 's4-get-bid-correlation')
          .expect(200);
        expectContractResponse('getBid', result);
        expect(result.body.meta.requestId).toBe('s4-get-bid-correlation');
        expect(result.body.data).toEqual({
          id: bidId,
          invoiceId,
          investorOrganizationId: investorOrg,
          offeredAmount: '42.5000',
          currency: 'USD',
          discountRate: '2.0000',
          maturityDate: '2026-02-01',
          status: 'accepted',
          createdAt: timestamp,
        });
      }

      await database.query(
        "UPDATE public.organization_members SET status = 'suspended' WHERE organization_id = $1 AND user_id = $2",
        [investorOrg, investorViewer.user.id],
      );
      for (const [id, caller] of [
        [bidId, unrelatedInvestor],
        [bidId, investorViewer],
        [randomUUID(), vendorViewer],
      ] as const) {
        expectContractResponse('getBid', await detail(id, caller.accessToken).expect(404));
      }
    });

    test('checks UUIDs, bearer sessions, account state, and rate limits', async () => {
      const owner = await registerAndLogin('s4-detail-auth');
      const bidId = randomUUID();
      expectContractResponse('getBid', await detail('not-a-uuid', owner.accessToken).expect(400));
      for (const result of [
        await request(detailApp.getHttpServer()).get(path(bidId)).expect(401),
        await detail(bidId, token()).expect(401),
      ]) {
        expectContractResponse('getBid', result);
        expect(result.headers['www-authenticate']).toBe('Bearer');
      }

      await database.query("UPDATE public.identity_users SET status = 'suspended' WHERE id = $1", [
        owner.user.id,
      ]);
      expectContractResponse('getBid', await detail(bidId, owner.accessToken).expect(403));
    });

    test('uses the access-session rate limit', async () => {
      const bidId = randomUUID();
      for (let attempt = 0; attempt < accessSessionAttemptsPerSource; attempt++) {
        await request(detailApp.getHttpServer()).get(path(bidId)).expect(401);
      }
      const blocked = await request(detailApp.getHttpServer()).get(path(bidId)).expect(429);
      expectContractResponse('getBid', blocked);
    });
  });

  describe('listInvoiceBids', () => {
    const path = (invoiceId: string) => `/api/v1/invoices/${invoiceId}/bids`;
    const list = (invoiceId: string, accessToken: string) =>
      auth(request(s4App.getHttpServer()).get(path(invoiceId)), accessToken);

    test('paginates only visible bids and returns their current statuses', async () => {
      const vendor = await registerAndLogin('s4-list-vendor');
      const vendorViewer = await registerAndLogin('s4-list-vendor-viewer');
      const investor = await registerAndLogin('s4-list-investor');
      const investorViewer = await registerAndLogin('s4-list-investor-viewer');
      const otherInvestor = await registerAndLogin('s4-list-other-investor');
      const vendorOrg = await seedOrg(vendor.user.id);
      const investorOrg = await seedOrg(investor.user.id, 'investor');
      const otherInvestorOrg = await seedOrg(otherInvestor.user.id, 'investor');
      await seedOrgMember(vendorOrg, vendorViewer.user.id, 'viewer');
      await seedOrgMember(investorOrg, investorViewer.user.id, 'viewer');
      const invoice = await seedInvoice(vendorOrg, { status: 'funded' });
      const anotherInvoice = await seedInvoice(vendorOrg, { status: 'listed' });
      const older = await seedBid(invoice, investorOrg, 'withdrawn', '2026-01-01T00:00:00Z');
      const newer = await seedBid(invoice, investorOrg, 'accepted', '2026-01-02T00:00:00Z');
      const newest = await seedBid(invoice, otherInvestorOrg, 'submitted', '2026-01-03T00:00:00Z');
      await seedBid(anotherInvoice, investorOrg, 'submitted', '2026-01-04T00:00:00Z');

      const vendorPage = await list(invoice, vendorViewer.accessToken)
        .set('X-Request-Id', 's4-list-bids-correlation')
        .expect(200);
      expectContractResponse('listInvoiceBids', vendorPage);
      expect(vendorPage.body.meta.requestId).toBe('s4-list-bids-correlation');
      expect(
        vendorPage.body.data.bids.map(({ id, status }: { id: string; status: string }) => [
          id,
          status,
        ]),
      ).toEqual([
        [newest, 'submitted'],
        [newer, 'accepted'],
        [older, 'withdrawn'],
      ]);

      const first = await list(invoice, investorViewer.accessToken).query({ limit: 1 }).expect(200);
      expectContractResponse('listInvoiceBids', first);
      expect(first.body.data.bids.map(({ id }: { id: string }) => id)).toEqual([newer]);
      expect(first.body.data.bids[0]).toMatchObject({
        investorOrganizationId: investorOrg,
        offeredAmount: '42.5000',
      });
      expect(first.body.data.bids[0]).not.toHaveProperty('message');
      expect(first.body.data.page.hasMore).toBe(true);

      const second = await list(invoice, investorViewer.accessToken)
        .query({ limit: 1, cursor: first.body.data.page.nextCursor })
        .expect(200);
      expectContractResponse('listInvoiceBids', second);
      expect(second.body.data.bids.map(({ id }: { id: string }) => id)).toEqual([older]);
      expect(second.body.data.page).toEqual({ hasMore: false, nextCursor: null });

      const exhausted = await list(invoice, investorViewer.accessToken)
        .query({ cursor: Buffer.from('2').toString('base64url') })
        .expect(200);
      expectContractResponse('listInvoiceBids', exhausted);
      expect(exhausted.body.data).toEqual({ bids: [], page: { hasMore: false, nextCursor: null } });

      const empty = await list(await seedInvoice(vendorOrg), vendorViewer.accessToken).expect(200);
      expectContractResponse('listInvoiceBids', empty);
      expect(empty.body.data).toEqual({ bids: [], page: { hasMore: false, nextCursor: null } });
    });

    test('conceals unknown and inaccessible invoices and rejects invalid sessions and pagination', async () => {
      const vendor = await registerAndLogin('s4-list-access-vendor');
      const investor = await registerAndLogin('s4-list-access-investor');
      const outsider = await registerAndLogin('s4-list-access-outsider');
      const vendorOrg = await seedOrg(vendor.user.id);
      const investorOrg = await seedOrg(investor.user.id, 'investor');
      await seedOrg(outsider.user.id, 'investor');
      const invoice = await seedInvoice(vendorOrg, { status: 'listed' });
      await seedBid(invoice, investorOrg, 'submitted', '2026-01-01T00:00:00Z');
      await database.query(
        "UPDATE public.organization_members SET status = 'suspended' WHERE organization_id = $1 AND user_id = $2",
        [investorOrg, investor.user.id],
      );

      for (const [id, caller] of [
        [invoice, outsider],
        [invoice, investor],
        [randomUUID(), vendor],
      ] as const) {
        const response = await list(id, caller.accessToken).expect(404);
        expectContractResponse('listInvoiceBids', response);
      }

      for (const response of [
        await request(s4App.getHttpServer()).get(path(invoice)).expect(401),
        await list(invoice, token()).expect(401),
      ]) {
        expectContractResponse('listInvoiceBids', response);
        expect(response.headers['www-authenticate']).toBe('Bearer');
      }

      for (const query of [{ limit: 0 }, { limit: 101 }, { cursor: 'bad!' }]) {
        expectContractResponse(
          'listInvoiceBids',
          await list(invoice, vendor.accessToken).query(query).expect(400),
        );
      }
      expectContractResponse(
        'listInvoiceBids',
        await list('not-a-uuid', vendor.accessToken).expect(400),
      );

      await database.query("UPDATE public.identity_users SET status = 'suspended' WHERE id = $1", [
        vendor.user.id,
      ]);
      expectContractResponse(
        'listInvoiceBids',
        await list(invoice, vendor.accessToken).expect(403),
      );
    });
  });

  describe('createInvoiceBid', () => {
    let bidApp: INestApplication;

    beforeEach(async () => {
      bidApp = await startApi(testDatabaseUrl, 'test');
    });

    afterEach(async () => {
      await bidApp?.close();
    });

    const bidPath = (invoiceId: string) => `/api/v1/invoices/${invoiceId}/bids`;
    const bidInput = (organizationId: string) => ({
      organizationId,
      offeredAmount: '1200.5000',
      currency: 'USD',
      discountRate: '2.1250',
      maturityDate: '2026-02-01',
      message: 'Bid note',
    });

    function postBid(invoiceId: string, accessToken: string, key: string = randomUUID()) {
      return auth(request(bidApp.getHttpServer()).post(bidPath(invoiceId)), accessToken).set(
        'Idempotency-Key',
        key,
      );
    }

    test('attributes bids to the selected organization and replays the original result once', async () => {
      const vendor = await registerAndLogin('s4-bid-vendor');
      const investor = await registerAndLogin('s4-bid-investor');
      const secondInvestor = await registerAndLogin('s4-bid-second-investor');
      const vendorOrg = await seedOrg(vendor.user.id);
      const otherOrg = await seedOrg(investor.user.id, 'investor');
      const selectedOrg = await seedOrg(secondInvestor.user.id, 'investor');
      await seedOrgMember(selectedOrg, investor.user.id, 'finance');
      const firstInvoice = await seedInvoice(vendorOrg, { status: 'partially_funded' });
      const otherInvoice = await seedInvoice(vendorOrg, { status: 'listed' });
      const key = randomUUID();
      const payload = bidInput(selectedOrg);
      const firstRequestId = randomUUID();

      const created = await postBid(firstInvoice, investor.accessToken, key)
        .set('X-Request-Id', firstRequestId)
        .send(payload)
        .expect(201);
      expectContractResponse('createInvoiceBid', created);
      expect(created.body.meta.requestId).toBe(firstRequestId);
      expect(created.body.data).toMatchObject({
        invoiceId: firstInvoice,
        investorOrganizationId: selectedOrg,
        offeredAmount: payload.offeredAmount,
        currency: payload.currency,
        discountRate: payload.discountRate,
        maturityDate: payload.maturityDate,
        status: 'submitted',
      });
      const { rows: bidRows } = await database.query(
        'SELECT investor_organization_id, message FROM public.invoice_bids WHERE id = $1',
        [created.body.data.id],
      );
      expect(bidRows).toEqual([
        { investor_organization_id: selectedOrg, message: payload.message },
      ]);
      const { rows: replayRows } = await database.query(
        'SELECT key_digest, payload_digest FROM public.invoice_bid_idempotency WHERE user_id = $1',
        [investor.user.id],
      );
      expect(replayRows).toEqual([
        { key_digest: digest(key), payload_digest: expect.stringMatching(/^[0-9a-f]{64}$/) },
      ]);

      for (const [invoiceId, changed] of [
        [firstInvoice, { ...payload, offeredAmount: '500' }],
        [firstInvoice, { ...payload, organizationId: otherOrg }],
        [otherInvoice, payload],
      ] as const) {
        const conflict = await postBid(invoiceId, investor.accessToken, key)
          .send(changed)
          .expect(409);
        expectContractResponse('createInvoiceBid', conflict);
      }

      // A different user can use the same key, but cannot submit a second active bid for this org.
      const alreadyBid = await postBid(firstInvoice, secondInvestor.accessToken, key)
        .send(payload)
        .expect(409);
      expectContractResponse('createInvoiceBid', alreadyBid);
      const independent = await postBid(otherInvoice, secondInvestor.accessToken, key)
        .send(payload)
        .expect(201);
      expectContractResponse('createInvoiceBid', independent);

      await database.query("UPDATE public.invoice_bids SET status = 'accepted' WHERE id = $1", [
        created.body.data.id,
      ]);
      await database.query("UPDATE public.invoices SET status = 'funded' WHERE id = $1", [
        firstInvoice,
      ]);
      const replayRequestId = randomUUID();
      const replay = await postBid(firstInvoice, investor.accessToken, key)
        .set('X-Request-Id', replayRequestId)
        .send(payload)
        .expect(201);
      expectContractResponse('createInvoiceBid', replay);
      expect(replay.body.data).toEqual(created.body.data);
      expect(replay.body.meta.requestId).toBe(replayRequestId);
      const audit = await database.query(
        'SELECT request_id FROM public.identity_audit_events WHERE actor_user_id = $1 AND action = $2',
        [investor.user.id, 'invoice.bid_created'],
      );
      expect(audit.rows).toEqual([{ request_id: firstRequestId }]);

      await database.query(
        "UPDATE public.organization_members SET status = 'suspended' WHERE organization_id = $1 AND user_id = $2",
        [selectedOrg, investor.user.id],
      );
      const revoked = await postBid(firstInvoice, investor.accessToken, key)
        .send(payload)
        .expect(404);
      expectContractResponse('createInvoiceBid', revoked);
    });

    test('enforces organization membership, roles, and invoice eligibility', async () => {
      const owner = await registerAndLogin('s4-bid-org-owner');
      const viewer = await registerAndLogin('s4-bid-org-viewer');
      const outsider = await registerAndLogin('s4-bid-org-outsider');
      const vendorOrg = await seedOrg(owner.user.id);
      const investorOrg = await seedOrg(owner.user.id, 'investor');
      const inactiveOrg = await seedOrg(owner.user.id, 'investor');
      await seedOrgMember(investorOrg, viewer.user.id, 'viewer');
      await database.query("UPDATE public.organizations SET status = 'suspended' WHERE id = $1", [
        inactiveOrg,
      ]);
      const listed = await seedInvoice(vendorOrg, { status: 'listed' });
      const draft = await seedInvoice(vendorOrg);
      const payload = bidInput(investorOrg);

      for (const [invoiceId, accessToken, organizationId, status] of [
        [listed, outsider.accessToken, investorOrg, 404],
        [listed, owner.accessToken, randomUUID(), 404],
        [listed, viewer.accessToken, investorOrg, 403],
        [listed, owner.accessToken, inactiveOrg, 403],
        [listed, owner.accessToken, vendorOrg, 403],
        [randomUUID(), owner.accessToken, investorOrg, 404],
        [draft, owner.accessToken, investorOrg, 409],
      ] as const) {
        const rejected = await postBid(invoiceId, accessToken)
          .send({ ...payload, organizationId })
          .expect(status);
        expectContractResponse('createInvoiceBid', rejected);
      }

      const missing = await request(bidApp.getHttpServer())
        .post(bidPath(listed))
        .set('Idempotency-Key', randomUUID())
        .send(payload)
        .expect(401);
      expectContractResponse('createInvoiceBid', missing);
      expect(missing.headers['www-authenticate']).toBe('Bearer');
      const invalid = await postBid(listed, token()).send(payload).expect(401);
      expectContractResponse('createInvoiceBid', invalid);
      expect(invalid.headers['www-authenticate']).toBe('Bearer');
    });

    test('validates the approved bid fields, business constraints, and idempotency header', async () => {
      const owner = await registerAndLogin('s4-bid-validation');
      const vendorOrg = await seedOrg(owner.user.id);
      const investorOrg = await seedOrg(owner.user.id, 'investor');
      const invoiceId = await seedInvoice(vendorOrg, { status: 'listed' });
      const payload = bidInput(investorOrg);
      const missingKey = await auth(
        request(bidApp.getHttpServer()).post(bidPath(invoiceId)),
        owner.accessToken,
      )
        .send(payload)
        .expect(400);
      expectContractResponse('createInvoiceBid', missingKey);
      for (const key of ['a'.repeat(15), 'a'.repeat(129)]) {
        const response = await postBid(invoiceId, owner.accessToken, key).send(payload).expect(400);
        expectContractResponse('createInvoiceBid', response);
      }
      const malformedId = await postBid('invalid-uuid', owner.accessToken)
        .send(payload)
        .expect(400);
      expectContractResponse('createInvoiceBid', malformedId);

      for (const invalid of [
        { organizationId: undefined },
        { organizationId: 'invalid-uuid' },
        { offeredAmount: 1200 },
        { discountRate: 'two' },
        { currency: 'usd' },
        { maturityDate: '2026-02-30' },
        { message: 'a'.repeat(1001) },
        { extraField: true },
      ]) {
        const response = await postBid(invoiceId, owner.accessToken)
          .send({ ...payload, ...invalid })
          .expect(400);
        expectContractResponse('createInvoiceBid', response);
      }
      for (const invalid of [
        { offeredAmount: '0.0000' },
        { discountRate: '-1' },
        { discountRate: '100.01' },
        { discountRate: '2.00001' },
        { currency: 'EUR' },
        { maturityDate: '2025-12-31' },
        { maturityDate: '2026-02-02' },
      ]) {
        const response = await postBid(invoiceId, owner.accessToken)
          .send({ ...payload, ...invalid })
          .expect(422);
        expectContractResponse('createInvoiceBid', response);
      }

      const valid = await postBid(invoiceId, owner.accessToken, 'b'.repeat(128))
        .send({
          ...payload,
          discountRate: '100.0000',
          maturityDate: '2026-01-01',
          message: undefined,
        })
        .expect(201);
      expectContractResponse('createInvoiceBid', valid);
    });

    test('serializes concurrent replays and permits only one active bid across members of an organization', async () => {
      const owner = await registerAndLogin('s4-bid-concurrent-owner');
      const admin = await registerAndLogin('s4-bid-concurrent-admin');
      const vendorOrg = await seedOrg(owner.user.id);
      const investorOrg = await seedOrg(owner.user.id, 'investor');
      const replayInvoice = await seedInvoice(vendorOrg, { status: 'listed' });
      const conflictInvoice = await seedInvoice(vendorOrg, { status: 'listed' });
      await seedOrgMember(investorOrg, admin.user.id, 'admin');
      const payload = bidInput(investorOrg);
      const key = randomUUID();
      const requests = Array.from({ length: 3 }, () => randomUUID());
      const [first, second] = await Promise.all([
        postBid(replayInvoice, owner.accessToken, key)
          .set('X-Request-Id', requests[0]!)
          .send(payload),
        postBid(replayInvoice, owner.accessToken, key)
          .set('X-Request-Id', requests[1]!)
          .send(payload),
      ]);
      expect([first.status, second.status]).toEqual([201, 201]);
      expect(first.body.data).toEqual(second.body.data);
      const competing = await Promise.all([
        postBid(conflictInvoice, owner.accessToken).set('X-Request-Id', requests[2]!).send(payload),
        postBid(conflictInvoice, admin.accessToken).send(payload),
      ]);
      expect(competing.map(({ status }) => status).sort()).toEqual([201, 409]);
      for (const response of [first, second, ...competing])
        expectContractResponse('createInvoiceBid', response);
      const result = await database.query(
        `SELECT b.invoice_id, count(*)::int AS effects
         FROM public.invoice_bids AS b
         JOIN public.invoice_bid_idempotency AS i ON i.bid_id = b.id
         WHERE b.invoice_id = ANY($1) GROUP BY b.invoice_id`,
        [[replayInvoice, conflictInvoice]],
      );
      expect(result.rows).toHaveLength(2);
      expect(result.rows.every(({ effects }) => effects === 1)).toBe(true);
      const replayAudit = await database.query(
        'SELECT request_id FROM public.identity_audit_events WHERE request_id = ANY($1)',
        [requests.slice(0, 2)],
      );
      expect(replayAudit.rows).toHaveLength(1);
    });

    test('rolls back the bid and replay record when the audit insert fails', async () => {
      const owner = await registerAndLogin('s4-bid-rollback');
      const vendorOrg = await seedOrg(owner.user.id);
      const investorOrg = await seedOrg(owner.user.id, 'investor');
      const invoiceId = await seedInvoice(vendorOrg, { status: 'listed' });
      const key = randomUUID();
      await database.query(
        `ALTER TABLE public.identity_audit_events ADD CONSTRAINT test_bid_audit_rollback
         CHECK (request_id <> 's4-bid-rollback-request') NOT VALID`,
      );
      try {
        const failed = await postBid(invoiceId, owner.accessToken, key)
          .set('X-Request-Id', 's4-bid-rollback-request')
          .send(bidInput(investorOrg))
          .expect(500);
        expectContractResponse('createInvoiceBid', failed);
        const bids = await database.query(
          'SELECT id FROM public.invoice_bids WHERE invoice_id = $1',
          [invoiceId],
        );
        const replays = await database.query(
          'SELECT bid_id FROM public.invoice_bid_idempotency WHERE user_id = $1',
          [owner.user.id],
        );
        expect(bids.rows).toEqual([]);
        expect(replays.rows).toEqual([]);
      } finally {
        await database.query(
          'ALTER TABLE public.identity_audit_events DROP CONSTRAINT test_bid_audit_rollback',
        );
      }
      const retried = await postBid(invoiceId, owner.accessToken, key)
        .send(bidInput(investorOrg))
        .expect(201);
      expectContractResponse('createInvoiceBid', retried);
    });

    test('uses the existing access-session rate limit', async () => {
      const invoiceId = randomUUID();
      for (let attempt = 0; attempt < accessSessionAttemptsPerSource; attempt++) {
        await request(bidApp.getHttpServer()).post(bidPath(invoiceId)).expect(401);
      }
      const blocked = await request(bidApp.getHttpServer()).post(bidPath(invoiceId)).expect(429);
      expectContractResponse('createInvoiceBid', blocked);
    });
  });
});

test('exercises the recorded runtime contract coverage', () => {
  expectRuntimeCoverage();
});
