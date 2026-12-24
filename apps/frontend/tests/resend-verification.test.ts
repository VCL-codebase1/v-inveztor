import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { resendVerification } from '../src/components/auth/resend-verification-action';

function emailRequest(email: string) {
  const form = new FormData();
  form.set('email', email);
  return form;
}

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test('submits only email to the public contract endpoint and returns generic feedback', async () => {
  const fetch = vi.fn(async (request: Request, init: RequestInit) => {
    expect(request.method).toBe('POST');
    expect(new URL(request.url).pathname).toBe('/api/v1/auth/resend-verification');
    expect(request.headers.has('authorization')).toBe(false);
    expect(init).toMatchObject({ cache: 'no-store', redirect: 'error' });
    expect(await request.json()).toEqual({ email: 'person@example.test' });
    return Response.json(
      { success: true, data: { message: 'Backend text must not be exposed' } },
      { status: 202 },
    );
  });
  vi.stubGlobal('fetch', fetch);
  const form = emailRequest(' person@example.test ');
  form.set('token', 'ignored');
  await expect(resendVerification({}, form)).resolves.toEqual({ received: true });
  expect(fetch).toHaveBeenCalledOnce();
});

test('rejects invalid email before reaching the API', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  await expect(resendVerification({}, emailRequest('not-an-email'))).resolves.toEqual({
    error: 'Enter a valid email address.',
  });
  expect(fetch).not.toHaveBeenCalled();
});

test.each([
  [400, 'Check your email address and try again.'],
  [403, 'Verification requests are currently unavailable.'],
  [429, 'Too many requests. Wait a moment and try again.'],
  [500, 'We could not confirm your request. Wait a moment before trying again.'],
])('returns safe feedback for status %d', async (status, error) => {
  const fetch = vi.fn(async () =>
    Response.json({ error: { message: 'private backend detail' } }, { status }),
  );
  vi.stubGlobal('fetch', fetch);
  await expect(resendVerification({}, emailRequest('person@example.test'))).resolves.toEqual({
    error,
  });
  expect(fetch).toHaveBeenCalledOnce();
});

test('does not retry if intake might have accepted the request already', async () => {
  const fetch = vi.fn(async () => {
    throw new Error('connection interrupted');
  });
  vi.stubGlobal('fetch', fetch);
  await expect(resendVerification({}, emailRequest('person@example.test'))).resolves.toEqual({
    error: 'We could not confirm your request. Wait a moment before trying again.',
  });
  expect(fetch).toHaveBeenCalledOnce();
});
