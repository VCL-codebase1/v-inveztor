import { afterEach, beforeEach, expect, test, vi } from 'vitest';

vi.mock('next/headers', () => ({
  headers: async () => new Headers({ host: '127.0.0.1:3002' }),
}));

import { verifyEmail } from '../src/components/auth/verify-email-action';

function verification(token: string) {
  const form = new FormData();
  form.set('token', token);
  return form;
}

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
  vi.stubEnv('ACCOUNT_WEB_ORIGIN', 'http://127.0.0.1:3000');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test('submits only the unchanged opaque token and returns a safe profile link', async () => {
  const token = 'opaque+example/token=';
  const fetch = vi.fn(async (request: Request, init: RequestInit) => {
    expect(request.method).toBe('POST');
    const url = new URL(request.url);
    expect(url.pathname).toBe('/api/v1/auth/verify-email');
    expect(url.search).toBe('');
    expect(request.headers.has('authorization')).toBe(false);
    expect(init).toMatchObject({ cache: 'no-store', redirect: 'error' });
    expect(await request.json()).toEqual({ token });
    return Response.json({ success: true, data: { message: 'Verified' } });
  });
  vi.stubGlobal('fetch', fetch);

  const form = verification(token);
  form.set('email', 'ignored@example.test');
  await expect(verifyEmail({}, form)).resolves.toEqual({
    verified: true,
    profileHref: 'http://127.0.0.1:3000/profile',
  });
  expect(fetch).toHaveBeenCalledOnce();
});

test('rejects a blank token without reaching the API', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  await expect(verifyEmail({}, verification('  '))).resolves.toEqual({
    error: 'Enter your email verification token.',
  });
  expect(fetch).not.toHaveBeenCalled();
});

test.each([
  [400, 'This verification token is invalid, expired, or already used.'],
  [401, 'This verification token is invalid, expired, or already used.'],
  [403, 'Email verification is currently unavailable.'],
  [429, 'Too many requests. Wait a moment and try again.'],
  [500, 'We could not confirm verification. Check your profile before trying again.'],
])('returns safe feedback for API status %d', async (status, error) => {
  const fetch = vi.fn(async () =>
    Response.json({ error: { message: 'private backend detail' } }, { status }),
  );
  vi.stubGlobal('fetch', fetch);
  await expect(verifyEmail({}, verification('fixture-token'))).resolves.toEqual({ error });
  expect(fetch).toHaveBeenCalledOnce();
});

test('does not retry when the API may already have consumed the token', async () => {
  const fetch = vi.fn(async () => {
    throw new Error('connection interrupted');
  });
  vi.stubGlobal('fetch', fetch);
  await expect(verifyEmail({}, verification('fixture-token'))).resolves.toEqual({
    error: 'We could not confirm verification. Check your profile before trying again.',
  });
  expect(fetch).toHaveBeenCalledOnce();
});
