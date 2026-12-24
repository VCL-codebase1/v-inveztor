import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const { getCookie } = vi.hoisted(() => ({ getCookie: vi.fn() }));
vi.mock('next/headers', () => ({ cookies: async () => ({ get: getCookie }) }));
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(path);
  },
}));

import { createCreditAssessment } from '../src/features/credit-assessments/actions';

const user = '10000000-0000-4000-8000-000000000001';
const org = '10000000-0000-4000-8000-000000000002';
const id = '10000000-0000-4000-8000-000000000003';
const profile = () => Response.json({ success: true, data: { id: user } });

function form(purpose = 'invoice_financing') {
  const data = new FormData();
  data.set('purpose', purpose);
  data.set('subjectId', id);
  data.set('applicationId', id);
  data.set('outcome', 'eligible');
  return data;
}

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
  getCookie.mockReset().mockReturnValue({ value: 'test-access' });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test.each([
  ['invoice_financing', org],
  ['purchase_order_financing', org],
  ['rent_financing', undefined],
  ['salary_financing', undefined],
] as const)('posts the approved %s purpose for the selected subject', async (purpose, scope) => {
  const fetch = vi.fn(async (request: Request) => {
    expect(request.headers.get('authorization')).toBe('Bearer test-access');
    if (request.method === 'GET') return profile();
    expect(request.method).toBe('POST');
    expect(new URL(request.url).pathname).toBe('/api/v1/credit-assessments');
    expect(await request.json()).toEqual({
      subjectType: scope ? 'organization' : 'user',
      subjectId: scope ?? user,
      purpose,
    });
    return Response.json(
      { success: true, data: { id, purpose, status: 'queued', outcome: null, reasonCodes: [] } },
      { status: 202 },
    );
  });
  vi.stubGlobal('fetch', fetch);
  await expect(createCreditAssessment(user, scope, form(purpose))).resolves.toEqual({
    assessment: { id, purpose, status: 'queued' },
  });
  expect(fetch).toHaveBeenCalledTimes(2);
});

test('rejects an unsupported purpose or malformed organization before calling the API', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  await expect(createCreditAssessment(user, undefined, form('unapproved'))).resolves.toHaveProperty(
    'error',
  );
  await expect(createCreditAssessment(user, 'bad-id', form())).resolves.toHaveProperty('error');
  expect(fetch).not.toHaveBeenCalled();
});

test('requires a session and blocks a request opened under a different signed-in account', async () => {
  const fetch = vi.fn(async () => profile());
  vi.stubGlobal('fetch', fetch);
  getCookie.mockReturnValueOnce(undefined);
  await expect(createCreditAssessment(user, undefined, form())).rejects.toThrow(
    '/sign-in?expired=1',
  );
  await expect(createCreditAssessment(id, undefined, form())).resolves.toEqual({
    error: 'The signed-in account has changed. Reload the page and try again.',
  });
  expect(fetch).toHaveBeenCalledTimes(1);
});

test.each([
  [400, 'Select a valid financing purpose.'],
  [403, 'You do not have permission to request a credit assessment for this subject.'],
  [404, 'Assessment subject unavailable.'],
  [409, 'A credit assessment with this purpose is already active for this subject.'],
  [422, 'The assessment request could not be accepted.'],
  [429, 'Too many requests. Wait a moment and try again.'],
])('handles HTTP %i without exposing private backend details', async (status, error) => {
  const fetch = vi.fn(async (request: Request) =>
    request.method === 'GET'
      ? profile()
      : Response.json({ error: { message: 'private' } }, { status }),
  );
  vi.stubGlobal('fetch', fetch);
  await expect(createCreditAssessment(user, org, form())).resolves.toEqual({ error });
  expect(fetch).toHaveBeenCalledTimes(2);
});

test('redirects when the request returns 401', async () => {
  vi.stubGlobal('fetch', async (request: Request) =>
    request.method === 'GET' ? profile() : Response.json({}, { status: 401 }),
  );
  await expect(createCreditAssessment(user, org, form())).rejects.toThrow('/sign-in?expired=1');
});

test.each(['transport', 'http'])(
  'reports an unconfirmed %s result without retrying',
  async (failure) => {
    const fetch = vi.fn(async (request: Request) => {
      if (request.method === 'GET') return profile();
      if (failure === 'transport') throw new Error('Connection closed');
      return Response.json({}, { status: 500 });
    });
    vi.stubGlobal('fetch', fetch);
    await expect(createCreditAssessment(user, org, form())).resolves.toEqual({
      error: 'We could not confirm the request. Check whether it was received before trying again.',
      unconfirmed: true,
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  },
);
