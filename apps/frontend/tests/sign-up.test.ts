import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const { setCookie } = vi.hoisted(() => ({ setCookie: vi.fn() }));
vi.mock('next/headers', () => ({
  cookies: async () => ({ set: setCookie }),
  headers: async () => new Headers({ host: '127.0.0.1:3002' }),
}));
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(path);
  },
}));

import { signUp } from '../src/components/auth/sign-up-action';

function registration(phoneNumber = '') {
  const form = new FormData();
  form.set('firstName', ' Test ');
  form.set('lastName', 'Account');
  form.set('email', ' person@example.test ');
  form.set('phoneNumber', phoneNumber);
  form.set('password', 'test-only example password');
  form.set('confirmPassword', 'test-only example password');
  return form;
}

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
  vi.stubEnv('ACCOUNT_WEB_ORIGIN', 'http://127.0.0.1:3000');
  setCookie.mockReset();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test('registers through OpenAPI, omits blank optional fields and opens the existing profile', async () => {
  vi.stubEnv('NODE_ENV', 'production');
  const fetch = vi.fn(async (request: Request) => {
    expect(request.method).toBe('POST');
    expect(new URL(request.url).pathname).toBe('/api/v1/auth/register');
    expect(request.headers.has('authorization')).toBe(false);
    expect(await request.json()).toEqual({
      firstName: 'Test',
      lastName: 'Account',
      email: 'person@example.test',
      password: 'test-only example password',
    });
    return Response.json(
      {
        success: true,
        data: { accessToken: 'fixture-access', refreshToken: 'fixture-refresh', expiresIn: 600 },
      },
      { status: 201 },
    );
  });
  vi.stubGlobal('fetch', fetch);
  await expect(signUp({}, registration())).rejects.toThrow('http://127.0.0.1:3000/profile');
  const options = { path: '/', httpOnly: true, sameSite: 'lax', secure: true };
  expect(setCookie).toHaveBeenNthCalledWith(1, '__Host-inveztor-access', 'fixture-access', {
    ...options,
    maxAge: 600,
  });
  expect(setCookie).toHaveBeenNthCalledWith(
    2,
    '__Host-inveztor-refresh',
    'fixture-refresh',
    options,
  );
});

test('rejects invalid phone and mismatched passwords before calling the API', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  await expect(signUp({}, registration('08012345678'))).resolves.toMatchObject({
    error: expect.stringMatching(/international format/),
  });
  const form = registration();
  form.set('confirmPassword', 'different test password');
  await expect(signUp({}, form)).resolves.toEqual({ error: 'Passwords must match.' });
  expect(fetch).not.toHaveBeenCalled();
});

test('passes a valid optional phone and keeps errors safe without creating a session', async () => {
  const fetch = vi.fn(async (request: Request) => {
    expect((await request.json()).phoneNumber).toBe('+2348012345678');
    return Response.json({ error: { message: 'private backend detail' } }, { status: 409 });
  });
  vi.stubGlobal('fetch', fetch);
  await expect(signUp({}, registration('+2348012345678'))).resolves.toMatchObject({
    error: expect.stringMatching(/If you already have an account, try signing in/),
  });
  expect(setCookie).not.toHaveBeenCalled();
});
