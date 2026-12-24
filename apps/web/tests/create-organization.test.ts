import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const { getCookie } = vi.hoisted(() => ({ getCookie: vi.fn() }));
vi.mock('next/headers', () => ({ cookies: async () => ({ get: getCookie }) }));
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(path);
  },
}));

import { createOrganization } from '../src/features/organizations/actions';

const profileId = '10000000-0000-4000-8000-000000000001';
const valid = { profileId, legalName: ' Example Partners ', type: 'investor' };

function payload(overrides: Record<string, string> = {}) {
  const form = new FormData();
  for (const [field, value] of Object.entries({ ...valid, ...overrides })) form.set(field, value);
  return form;
}

function response(data: unknown, status = 200) {
  return Response.json({ success: true, data }, { status });
}

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
  getCookie.mockReset();
  getCookie.mockImplementation((name) =>
    name === 'inveztor-access' ? { value: 'test-credential' } : undefined,
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test.each([
  { optional: { tradingName: ' ', registrationNumber: '' }, expected: {} },
  {
    optional: { tradingName: ' Example ', registrationNumber: ' RC-456 ' },
    expected: { tradingName: 'Example', registrationNumber: 'RC-456' },
  },
])(
  'only submits approved organization fields and reflects the returned status',
  async ({ optional, expected }) => {
    const fetch = vi.fn(async (request: Request) => {
      expect(request.headers.get('authorization')).toBe('Bearer test-credential');
      const path = new URL(request.url).pathname;
      if (path === '/api/v1/users/me' && request.method === 'GET') {
        return response({ id: profileId });
      }
      expect(path).toBe('/api/v1/organizations');
      expect(request.method).toBe('POST');
      expect(await request.json()).toEqual({
        legalName: 'Example Partners',
        type: 'investor',
        ...expected,
      });
      return response(
        { legalName: 'Example Partners', status: 'pending_verification', id: 'other-data' },
        201,
      );
    });
    vi.stubGlobal('fetch', fetch);

    await expect(createOrganization(payload({ ...optional, status: 'active' }))).resolves.toEqual({
      organization: { legalName: 'Example Partners', status: 'pending_verification' },
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  },
);

test('validates the form before contacting the API', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);

  const invalid = [
    ['legalName', ' '],
    ['legalName', 'x'.repeat(201)],
    ['type', 'financier'],
    ['tradingName', 'x'.repeat(201)],
    ['registrationNumber', 'x'.repeat(101)],
  ] as const;
  for (const [field, value] of invalid) {
    await expect(createOrganization(payload({ [field]: value }))).resolves.toHaveProperty('error');
  }
  expect(fetch).not.toHaveBeenCalled();
});

test('requires a session and blocks a form opened under a different account', async () => {
  const fetch = vi.fn(async () => response({ id: 'different-account' }));
  vi.stubGlobal('fetch', fetch);
  getCookie.mockReturnValueOnce(undefined);

  await expect(createOrganization(payload())).rejects.toThrow('/sign-in?expired=1');
  expect(fetch).not.toHaveBeenCalled();
  await expect(createOrganization(payload())).resolves.toHaveProperty(
    'error',
    expect.stringContaining('account has changed'),
  );
  expect(fetch).toHaveBeenCalledOnce();
});

test.each([
  [400, 'Check your organization details'],
  [403, 'do not have permission'],
  [409, 'already belong to an organization'],
  [422, 'Check your organization details'],
  [429, 'Too many requests'],
  [500, 'could not confirm creation'],
] as const)(
  'shows safe copy for organization HTTP %i without retrying',
  async (status, message) => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(response({ id: profileId }))
      .mockResolvedValueOnce(Response.json({ error: { message: 'private detail' } }, { status }));
    vi.stubGlobal('fetch', fetch);

    const result = await createOrganization(payload());
    expect(result.error).toContain(message);
    expect(result.error).not.toContain('private detail');
    expect(result.organization).toBeUndefined();
    expect(fetch).toHaveBeenCalledTimes(2);
  },
);

test('asks the user to sign back in if the session expires before organization creation', async () => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(response({ id: profileId }))
      .mockResolvedValueOnce(new Response(null, { status: 401 })),
  );

  await expect(createOrganization(payload())).rejects.toThrow('/sign-in?expired=1');
});
