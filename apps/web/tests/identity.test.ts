import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const { jar, revalidatePath } = vi.hoisted(() => ({
  jar: { get: vi.fn(), set: vi.fn() },
  revalidatePath: vi.fn(),
}));
vi.mock('next/cache', () => ({ revalidatePath }));
vi.mock('next/headers', () => ({ cookies: async () => jar }));
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(path);
  },
}));

import {
  renewSession,
  requestPasswordReset,
  resendVerification,
  resetPassword,
  revokeMySession,
  saveProfile,
  signIn,
  signOut,
  signUp,
  verifyEmail,
} from '../src/features/identity/actions';
import { listMySessions } from '../src/lib/identity';

const user = {
  id: '10000000-0000-4000-8000-000000000001',
  firstName: 'Example',
  lastName: 'Account',
  phoneNumber: null,
};
const session = {
  accessToken: 'fake-access',
  refreshToken: 'fake-refresh',
  tokenType: 'Bearer',
  expiresIn: 600,
  user,
};

function payload(values: Record<string, string>) {
  const form = new FormData();
  for (const [name, value] of Object.entries(values)) form.set(name, value);
  return form;
}

function success<T>(data: T) {
  return Response.json({ success: true, data, meta: { requestId: 'test' } });
}

function accessCookie(value: string) {
  jar.get.mockImplementation((name: string) =>
    name === 'inveztor-access' ? { value } : undefined,
  );
}

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
  jar.get.mockReset();
  jar.set.mockReset();
  revalidatePath.mockReset();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test('signs in by email through the contract and sets HttpOnly cookies', async () => {
  const fetch = vi.fn(async (request: Request) => {
    expect(request.method).toBe('POST');
    expect(new URL(request.url).pathname).toBe('/api/v1/auth/login');
    expect(await request.json()).toEqual({
      identifier: 'person@example.test',
      password: 'example password',
    });
    return success(session);
  });
  vi.stubGlobal('fetch', fetch);

  await expect(
    signIn(payload({ email: ' person@example.test ', password: 'example password' })),
  ).rejects.toThrow('/profile');
  expect(fetch).toHaveBeenCalledOnce();
  expect(jar.set).toHaveBeenCalledWith('inveztor-access', 'fake-access', {
    path: '/',
    sameSite: 'lax',
    httpOnly: true,
    secure: false,
    maxAge: 600,
  });
  expect(jar.set).toHaveBeenCalledWith('inveztor-refresh', 'fake-refresh', {
    path: '/',
    sameSite: 'lax',
    httpOnly: true,
    secure: false,
  });
});

test('rejects invalid identifiers and keeps backend auth error details private', async () => {
  const fetch = vi.fn(async () =>
    Response.json({ error: { message: 'internal-only detail' } }, { status: 401 }),
  );
  vi.stubGlobal('fetch', fetch);

  await expect(
    signIn(payload({ email: '+2341234567890', password: 'test' })),
  ).resolves.toHaveProperty('error');
  expect(fetch).not.toHaveBeenCalled();
  await expect(
    signIn(payload({ email: 'person@example.test', password: 'test' })),
  ).resolves.toEqual({
    error: 'The email address or password is incorrect.',
  });
  expect(jar.set).not.toHaveBeenCalled();
});

test('renews expired sessions and uses replacement tokens', async () => {
  jar.get.mockImplementation((name: string) =>
    name === 'inveztor-refresh' ? { value: 'previous-refresh' } : undefined,
  );
  vi.stubGlobal(
    'fetch',
    vi.fn(async (request: Request) => {
      expect(new URL(request.url).pathname).toBe('/api/v1/auth/refresh');
      expect(await request.json()).toEqual({ refreshToken: 'previous-refresh' });
      return success(session);
    }),
  );
  await expect(renewSession()).rejects.toThrow('/profile');
  expect(jar.set).toHaveBeenCalledWith(
    'inveztor-refresh',
    'fake-refresh',
    expect.objectContaining({ httpOnly: true }),
  );
});

test('clears the renewal token if the rotation outcome is unknown', async () => {
  jar.get.mockImplementation((name: string) =>
    name === 'inveztor-refresh' ? { value: 'previous-refresh' } : undefined,
  );
  const fetch = vi.fn(async () => {
    throw new Error('network failed');
  });
  vi.stubGlobal('fetch', fetch);
  await expect(renewSession()).resolves.toHaveProperty(
    'error',
    'Your session could not be continued. Sign in again.',
  );
  expect(fetch).toHaveBeenCalledOnce();
  expect(jar.set).toHaveBeenCalledWith(
    'inveztor-refresh',
    '',
    expect.objectContaining({ maxAge: 0 }),
  );
});

test('signs out through the API and clears both cookies', async () => {
  accessCookie('fake-access');
  vi.stubGlobal(
    'fetch',
    vi.fn(async (request: Request) => {
      expect(request.method).toBe('POST');
      expect(new URL(request.url).pathname).toBe('/api/v1/auth/logout');
      expect(request.headers.get('Authorization')).toBe('Bearer fake-access');
      expect(await request.text()).toBe('');
      return new Response(null, { status: 204 });
    }),
  );
  await expect(signOut()).rejects.toThrow('/sign-in');
  for (const name of ['inveztor-access', 'inveztor-refresh']) {
    expect(jar.set).toHaveBeenCalledWith(name, '', expect.objectContaining({ maxAge: 0 }));
  }
});

test('updates only permitted profile fields and clears a blank phone number with null', async () => {
  accessCookie('fake-access');
  const fetch = vi.fn(async (request: Request) => {
    expect(new URL(request.url).pathname).toBe('/api/v1/users/me');
    expect(request.headers.get('Authorization')).toBe('Bearer fake-access');
    if (request.method === 'GET') return success(user);
    expect(request.method).toBe('PATCH');
    expect(await request.json()).toEqual({ firstName: 'Updated', phoneNumber: null });
    return success({ ...user, firstName: 'Updated' });
  });
  vi.stubGlobal('fetch', fetch);
  await expect(
    saveProfile(
      payload({
        profileId: user.id,
        firstName: ' Updated ',
        phoneNumber: '',
        email: 'other@example.test',
      }),
    ),
  ).resolves.toEqual({ saved: { firstName: 'Updated', lastName: 'Account', phoneNumber: null } });
  expect(fetch).toHaveBeenCalledTimes(2);
});

test('blocks a stale profile form when another account is signed in', async () => {
  accessCookie('fake-access');
  const fetch = vi.fn(async () => success(user));
  vi.stubGlobal('fetch', fetch);
  await expect(
    saveProfile(payload({ profileId: 'another-account', firstName: 'Updated' })),
  ).resolves.toHaveProperty('error');
  expect(fetch).toHaveBeenCalledOnce();
});

const registration = {
  firstName: ' Example ',
  lastName: 'Account',
  email: 'person@example.test',
  password: 'example password',
  confirmPassword: 'example password',
};

test.each([
  { phone: ' ', expected: {} },
  { phone: '+2348012345678', expected: { phoneNumber: '+2348012345678' } },
])(
  'registers with the approved payload and starts an HttpOnly session',
  async ({ phone, expected }) => {
    const fetch = vi.fn(async (request: Request) => {
      expect(request.method).toBe('POST');
      expect(new URL(request.url).pathname).toBe('/api/v1/auth/register');
      expect(await request.json()).toEqual({
        firstName: 'Example',
        lastName: 'Account',
        email: 'person@example.test',
        password: 'example password',
        ...expected,
      });
      return Response.json({ success: true, data: session }, { status: 201 });
    });
    vi.stubGlobal('fetch', fetch);

    await expect(
      signUp(payload({ ...registration, phoneNumber: phone, terms: 'checked' })),
    ).rejects.toThrow('/profile');
    expect(fetch).toHaveBeenCalledOnce();
    expect(jar.set).toHaveBeenCalledWith(
      'inveztor-access',
      'fake-access',
      expect.objectContaining({ httpOnly: true }),
    );
    expect(jar.set).toHaveBeenCalledWith(
      'inveztor-refresh',
      'fake-refresh',
      expect.objectContaining({ httpOnly: true }),
    );
  },
);

test('rejects incomplete or invalid registration before sending a request', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);

  const invalidValues = [
    ['firstName', ' '],
    ['lastName', 'a'.repeat(101)],
    ['email', 'bad email'],
    ['phoneNumber', '08012345678'],
    ['password', 'short'],
    ['confirmPassword', 'different password'],
  ] as const;
  for (const [field, value] of invalidValues) {
    await expect(signUp(payload({ ...registration, [field]: value }))).resolves.toHaveProperty(
      'error',
    );
  }
  expect(fetch).not.toHaveBeenCalled();
  expect(jar.set).not.toHaveBeenCalled();
});

test.each([
  [400, 'Check your account details'],
  [403, 'Account creation is currently unavailable'],
  [409, 'If you already have an account, try signing in'],
  [422, 'Check your account details'],
  [429, 'Too many requests'],
  [500, 'Try signing in before submitting again'],
] as const)(
  'handles registration HTTP %i without leaking backend details or issuing cookies',
  async (status, message) => {
    const fetch = vi.fn(async () =>
      Response.json({ error: { message: 'private backend detail' } }, { status }),
    );
    vi.stubGlobal('fetch', fetch);

    const result = await signUp(payload(registration));
    expect(result.error).toContain(message);
    expect(result.error).not.toContain('private backend detail');
    expect(fetch).toHaveBeenCalledOnce();
    expect(jar.set).not.toHaveBeenCalled();
  },
);

test('does not retry an unconfirmed registration', async () => {
  const fetch = vi.fn(async () => {
    throw new Error('request timed out');
  });
  vi.stubGlobal('fetch', fetch);

  await expect(signUp(payload(registration))).resolves.toHaveProperty(
    'error',
    expect.stringContaining('Try signing in'),
  );
  expect(fetch).toHaveBeenCalledOnce();
  expect(jar.set).not.toHaveBeenCalled();
});

const resetInput = {
  token: 'opaque+token/value=',
  newPassword: ' a new password ',
  confirmPassword: ' a new password ',
};

test('sends only the reset token and exact new password without a session', async () => {
  const fetch = vi.fn(async (request: Request) => {
    expect(request.method).toBe('POST');
    expect(new URL(request.url).pathname).toBe('/api/v1/auth/reset-password');
    expect(new URL(request.url).search).toBe('');
    expect(request.headers.get('Authorization')).toBeNull();
    expect(await request.json()).toEqual({
      token: resetInput.token,
      newPassword: resetInput.newPassword,
    });
    return success({ message: 'Password reset successfully.' });
  });
  vi.stubGlobal('fetch', fetch);

  await expect(
    resetPassword(payload({ ...resetInput, email: 'ignored@example.test' })),
  ).resolves.toEqual({ completed: true });
  expect(fetch).toHaveBeenCalledOnce();
  expect(jar.get).not.toHaveBeenCalled();
  expect(jar.set).not.toHaveBeenCalled();
});

test('rejects missing tokens and invalid password confirmation before calling the API', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);

  for (const invalid of [
    { token: ' ' },
    { newPassword: 'short' },
    { confirmPassword: 'different password' },
  ]) {
    await expect(resetPassword(payload({ ...resetInput, ...invalid }))).resolves.toHaveProperty(
      'error',
    );
  }
  expect(fetch).not.toHaveBeenCalled();
});

test.each([
  [400, 'Check the reset token and new password'],
  [401, 'invalid, expired, or already used'],
  [403, 'Password reset is currently unavailable'],
  [404, 'invalid, expired, or already used'],
  [409, 'invalid, expired, or already used'],
  [422, 'Check the reset token and new password'],
  [429, 'Too many requests'],
  [500, 'Try signing in with your new password first'],
] as const)('handles reset HTTP %i without exposing API details', async (status, message) => {
  const fetch = vi.fn(async () =>
    Response.json({ error: { message: 'private backend detail' } }, { status }),
  );
  vi.stubGlobal('fetch', fetch);

  const result = await resetPassword(payload(resetInput));
  expect(result.completed).toBeUndefined();
  expect(result.error).toContain(message);
  expect(result.error).not.toContain('private backend detail');
  expect(fetch).toHaveBeenCalledOnce();
  expect(jar.set).not.toHaveBeenCalled();
});

test('does not retry a reset when its outcome is uncertain', async () => {
  const fetch = vi.fn(async () => {
    throw new Error('request timed out');
  });
  vi.stubGlobal('fetch', fetch);

  await expect(resetPassword(payload(resetInput))).resolves.toHaveProperty(
    'error',
    expect.stringContaining('Try signing in with your new password first'),
  );
  expect(fetch).toHaveBeenCalledOnce();
});

test('verifies the exact opaque token without requiring or issuing a session', async () => {
  const fetch = vi.fn(async (request: Request) => {
    expect(request.method).toBe('POST');
    expect(new URL(request.url).pathname).toBe('/api/v1/auth/verify-email');
    expect(new URL(request.url).search).toBe('');
    expect(request.headers.get('Authorization')).toBeNull();
    expect(await request.json()).toEqual({ token: 'opaque+test/token=' });
    return success({ message: 'Email verified successfully.' });
  });
  vi.stubGlobal('fetch', fetch);

  await expect(
    verifyEmail(payload({ token: 'opaque+test/token=', email: 'ignored@example.test' })),
  ).resolves.toEqual({ verified: true });
  expect(fetch).toHaveBeenCalledOnce();
  expect(jar.get).not.toHaveBeenCalled();
  expect(jar.set).not.toHaveBeenCalled();
});

test('rejects missing, blank and non-text verification tokens locally', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  const file = new FormData();
  file.set('token', new Blob(['example']), 'token.txt');

  for (const form of [new FormData(), payload({ token: ' ' }), file]) {
    await expect(verifyEmail(form)).resolves.toHaveProperty('error');
  }
  expect(fetch).not.toHaveBeenCalled();
});

test.each([
  [400, 'invalid, expired, or already used'],
  [401, 'invalid, expired, or already used'],
  [403, 'Email verification is currently unavailable'],
  [404, 'invalid, expired, or already used'],
  [409, 'invalid, expired, or already used'],
  [422, 'invalid, expired, or already used'],
  [429, 'Too many requests'],
  [500, 'Check your profile before trying again'],
] as const)('handles verification HTTP %i with safe feedback', async (status, message) => {
  const fetch = vi.fn(async () =>
    Response.json({ error: { message: 'private backend detail' } }, { status }),
  );
  vi.stubGlobal('fetch', fetch);

  const result = await verifyEmail(payload({ token: 'opaque-test' }));
  expect(result.verified).toBeUndefined();
  expect(result.error).toContain(message);
  expect(result.error).not.toContain('private backend detail');
  expect(fetch).toHaveBeenCalledOnce();
  expect(jar.set).not.toHaveBeenCalled();
});

test('does not retry a timed-out single-use verification request', async () => {
  const fetch = vi.fn(async () => {
    throw new Error('request timed out');
  });
  vi.stubGlobal('fetch', fetch);

  await expect(verifyEmail(payload({ token: 'opaque-test' }))).resolves.toHaveProperty(
    'error',
    expect.stringContaining('Check your profile before trying again'),
  );
  expect(fetch).toHaveBeenCalledOnce();
});

describe.each([
  {
    path: '/api/v1/auth/forgot-password',
    requestEmail: requestPasswordReset,
    disabledMessage: 'Password reset requests are currently unavailable',
  },
  {
    path: '/api/v1/auth/resend-verification',
    requestEmail: resendVerification,
    disabledMessage: 'Verification requests are currently unavailable',
  },
])('$path', ({ path, requestEmail, disabledMessage }) => {
  test.each(['Eligible account found.', 'No eligible account found.'])(
    'uses the same acceptance state without exposing the API message',
    async (message) => {
      const fetch = vi.fn(async (request: Request) => {
        expect(request.method).toBe('POST');
        expect(new URL(request.url).pathname).toBe(path);
        expect(new URL(request.url).search).toBe('');
        expect(request.headers.get('Authorization')).toBeNull();
        expect(await request.json()).toEqual({ email: 'person@example.test' });
        return Response.json({ success: true, data: { message } }, { status: 202 });
      });
      vi.stubGlobal('fetch', fetch);

      await expect(
        requestEmail(payload({ email: ' person@example.test ', token: 'ignored' })),
      ).resolves.toEqual({ received: true });
      expect(fetch).toHaveBeenCalledOnce();
      expect(jar.get).not.toHaveBeenCalled();
      expect(jar.set).not.toHaveBeenCalled();
    },
  );

  test('rejects an invalid email without calling the API', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);

    await expect(requestEmail(payload({ email: 'not an email address' }))).resolves.toHaveProperty(
      'error',
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  test.each([
    [400, 'Check your email address'],
    [403, disabledMessage],
    [422, 'Check your email address'],
    [429, 'Too many requests'],
    [500, 'We could not confirm your request'],
  ] as const)(
    'handles HTTP %i with safe feedback and no automatic retry',
    async (status, message) => {
      const fetch = vi.fn(async () =>
        Response.json({ error: { message: 'private backend detail' } }, { status }),
      );
      vi.stubGlobal('fetch', fetch);

      const result = await requestEmail(payload({ email: 'person@example.test' }));
      expect(result.received).toBeUndefined();
      expect(result.error).toContain(message);
      expect(result.error).not.toContain('private backend detail');
      expect(fetch).toHaveBeenCalledOnce();
    },
  );

  test('does not retry a request when the response is lost', async () => {
    const fetch = vi.fn(async () => {
      throw new Error('request timed out');
    });
    vi.stubGlobal('fetch', fetch);

    await expect(requestEmail(payload({ email: 'person@example.test' }))).resolves.toHaveProperty(
      'error',
      expect.stringContaining('We could not confirm your request'),
    );
    expect(fetch).toHaveBeenCalledOnce();
  });
});

test.each([undefined, 'opaque+cursor/value='])(
  'lists the caller’s sessions with cursor %s',
  async (cursor) => {
    const page = {
      sessions: [
        {
          id: user.id,
          current: true,
          createdAt: '2026-12-01T10:00:00Z',
          lastSeenAt: '2026-12-01T10:00:00Z',
        },
      ],
      page: { hasMore: true, nextCursor: 'next' },
    };
    const fetch = vi.fn(async (request: Request) => {
      const url = new URL(request.url);
      expect(request.method).toBe('GET');
      expect(url.pathname).toBe('/api/v1/users/me/sessions');
      expect([...url.searchParams]).toEqual(cursor ? [['cursor', cursor]] : []);
      expect(request.headers.get('authorization')).toBe('Bearer test-access');
      expect(await request.text()).toBe('');
      return success(page);
    });
    vi.stubGlobal('fetch', fetch);

    await expect(listMySessions('test-access', cursor)).resolves.toEqual({
      result: page,
      status: 200,
    });
    expect(fetch).toHaveBeenCalledOnce();
  },
);

test.each([400, 401, 403, 429, 500])(
  'preserves session list HTTP %i for safe screen feedback',
  async (status) => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json({ error: { message: 'private backend detail' } }, { status }),
      ),
    );
    await expect(listMySessions('test-access')).resolves.toEqual({ result: undefined, status });
  },
);

test('revokes one session with the current bearer credential and refreshes the list on HTTP 204', async () => {
  accessCookie('fake-access');
  const fetch = vi.fn(async (request: Request) => {
    expect(request.method).toBe('DELETE');
    expect(new URL(request.url).pathname).toBe('/api/v1/users/me/sessions/' + user.id);
    expect(request.headers.get('authorization')).toBe('Bearer fake-access');
    expect(await request.text()).toBe('');
    return new Response(null, { status: 204 });
  });
  vi.stubGlobal('fetch', fetch);

  await expect(revokeMySession(user.id)).resolves.toEqual({});
  expect(fetch).toHaveBeenCalledOnce();
  expect(revalidatePath).toHaveBeenCalledExactlyOnceWith('/profile/sessions');
  expect(jar.set).not.toHaveBeenCalled();
});

test('requires an access cookie and a valid session UUID before making a revocation request', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);

  await expect(revokeMySession(user.id)).rejects.toThrow('/sign-in?expired=1');
  accessCookie('fake-access');
  await expect(revokeMySession('../invalid')).resolves.toHaveProperty(
    'error',
    'This session is invalid.',
  );
  expect(fetch).not.toHaveBeenCalled();
  expect(revalidatePath).not.toHaveBeenCalled();
});

test.each([
  [400, 'session is invalid', false],
  [403, 'do not have permission', false],
  [404, 'no longer active', true],
  [409, 'no longer active', true],
  [429, 'Too many requests', false],
  [500, 'could not confirm', false],
] as const)('handles revoke HTTP %i with safe feedback', async (status, message, refresh) => {
  accessCookie('fake-access');
  const fetch = vi.fn(async () =>
    Response.json({ error: { message: 'internal only' } }, { status }),
  );
  vi.stubGlobal('fetch', fetch);

  const result = await revokeMySession(user.id);
  expect(result.error).toContain(message);
  expect(result.error).not.toContain('internal only');
  expect(fetch).toHaveBeenCalledOnce();
  expect(revalidatePath).toHaveBeenCalledTimes(refresh ? 1 : 0);
});

test('redirects if the API reports an expired session during revocation', async () => {
  accessCookie('fake-access');
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(null, { status: 401 })),
  );
  await expect(revokeMySession(user.id)).rejects.toThrow('/sign-in?expired=1');
  expect(revalidatePath).not.toHaveBeenCalled();
});

test('does not retry an unconfirmed revocation', async () => {
  accessCookie('fake-access');
  const fetch = vi.fn(async () => {
    throw new Error('network error');
  });
  vi.stubGlobal('fetch', fetch);

  await expect(revokeMySession(user.id)).resolves.toHaveProperty(
    'error',
    expect.stringContaining('could not confirm'),
  );
  expect(fetch).toHaveBeenCalledOnce();
  expect(revalidatePath).not.toHaveBeenCalled();
});
