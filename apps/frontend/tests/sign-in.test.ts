import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const { setCookie, requestHeaders } = vi.hoisted(() => ({
  setCookie: vi.fn(),
  requestHeaders: new Headers({ host: '127.0.0.1:3002' }),
}));

vi.mock('next/headers', () => ({
  cookies: async () => ({ set: setCookie }),
  headers: async () => requestHeaders,
}));
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(path);
  },
}));

import { signIn } from '../src/components/auth/sign-in-action';
import { accountDestination } from '../src/lib/sign-in-destination';

function credentials(email = ' person@example.test ') {
  const form = new FormData();
  form.set('email', email);
  form.set('password', 'test-only example password');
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

test('signs in via the contract and hands host-only cookies to the existing profile', async () => {
  vi.stubEnv('NODE_ENV', 'production');
  const fetch = vi.fn(async (request: Request, init: RequestInit) => {
    expect(request.method).toBe('POST');
    expect(new URL(request.url).pathname).toBe('/api/v1/auth/login');
    expect(request.headers.has('authorization')).toBe(false);
    expect(init).toMatchObject({ cache: 'no-store', redirect: 'error' });
    expect(await request.json()).toEqual({
      identifier: 'person@example.test',
      password: 'test-only example password',
    });
    return Response.json({
      success: true,
      data: { accessToken: 'fixture-access', refreshToken: 'fixture-refresh', expiresIn: 600 },
    });
  });
  vi.stubGlobal('fetch', fetch);

  await expect(signIn({}, credentials())).rejects.toThrow('http://127.0.0.1:3000/profile');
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

test('rejects unsupported identifiers locally and keeps login failures generic', async () => {
  const fetch = vi.fn(async () =>
    Response.json({ error: { message: 'private backend detail' } }, { status: 401 }),
  );
  vi.stubGlobal('fetch', fetch);
  await expect(signIn({}, credentials('+2341234567890'))).resolves.toEqual({
    error: 'Enter your email address and password.',
  });
  expect(fetch).not.toHaveBeenCalled();
  await expect(signIn({}, credentials())).resolves.toEqual({
    error: 'The email address or password is incorrect.',
  });
  expect(setCookie).not.toHaveBeenCalled();
});

test('handles rate limiting and transport errors without changing the session', async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 429 }))
    .mockRejectedValueOnce(new Error('private backend detail'));
  vi.stubGlobal('fetch', fetch);
  await expect(signIn({}, credentials())).resolves.toEqual({
    error: 'Too many requests. Wait a moment and try again.',
  });
  await expect(signIn({}, credentials())).resolves.toEqual({
    error: 'The service is unavailable. Try again.',
  });
  expect(setCookie).not.toHaveBeenCalled();
});

test('leaves the profile same-origin for production or a mismatched local hostname', () => {
  expect(accountDestination('/profile', 'public.example.test', 'https://other.example.test')).toBe(
    '/profile',
  );
  expect(accountDestination('/profile', 'localhost:3002', 'http://127.0.0.1:3000')).toBe(
    '/profile',
  );
  expect(accountDestination('/forgot-password', '127.0.0.1:3002', 'http://127.0.0.1:3000')).toBe(
    'http://127.0.0.1:3000/forgot-password',
  );
});
