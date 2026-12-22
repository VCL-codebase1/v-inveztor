import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const { revalidatePath, getCookie } = vi.hoisted(() => ({
  revalidatePath: vi.fn(),
  getCookie: vi.fn(),
}));
vi.mock('next/cache', () => ({ revalidatePath }));
vi.mock('next/headers', () => ({ cookies: async () => ({ get: getCookie }) }));
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(path);
  },
}));

import { updateOrganization } from '../src/features/organizations/actions';

const id = '10000000-0000-4000-8000-000000000001';
const actor = '10000000-0000-4000-8000-000000000002';
const profile = () => Response.json({ success: true, data: { id: actor } });
function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
  revalidatePath.mockClear();
  getCookie.mockReset().mockReturnValue({ value: 'test-access' });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test('sends only supplied editable fields, using null to clear an optional value', async () => {
  const fetch = vi.fn(async (request: Request) => {
    expect(request.headers.get('authorization')).toBe('Bearer test-access');
    if (request.method === 'GET') return profile();
    expect(request.method).toBe('PATCH');
    expect(new URL(request.url).pathname).toBe('/api/v1/organizations/' + id);
    expect(await request.json()).toEqual({ legalName: 'New legal name', tradingName: null });
    return Response.json({ success: true, data: { id } });
  });
  vi.stubGlobal('fetch', fetch);

  await expect(
    updateOrganization(
      id,
      actor,
      form({ legalName: ' New legal name ', tradingName: ' ', type: 'other', status: 'active' }),
    ),
  ).resolves.toEqual({ saved: true });
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(revalidatePath.mock.calls).toEqual([['/organizations'], ['/organizations/' + id]]);
});

test('rejects missing authentication, invalid fields and empty changes before calling the API', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);

  getCookie.mockReturnValueOnce(undefined);
  await expect(updateOrganization(id, actor, form({ legalName: 'New name' }))).rejects.toThrow(
    '/sign-in?expired=1',
  );
  await expect(updateOrganization(id, actor, form({ type: 'other' }))).resolves.toHaveProperty(
    'error',
  );
  await expect(updateOrganization(id, actor, form({ legalName: ' ' }))).resolves.toHaveProperty(
    'error',
  );
  await expect(
    updateOrganization('invalid', actor, form({ legalName: 'New name' })),
  ).resolves.toHaveProperty('error');
  expect(fetch).not.toHaveBeenCalled();
});

test('blocks a form opened under a different account', async () => {
  const fetch = vi.fn(async () => profile());
  vi.stubGlobal('fetch', fetch);

  await expect(updateOrganization(id, id, form({ legalName: 'New name' }))).resolves.toHaveProperty(
    'error',
    expect.stringContaining('account has changed'),
  );
  expect(fetch).toHaveBeenCalledOnce();
});

test.each([
  [400, 'Check your organization details'],
  [403, 'Only owners and admins'],
  [404, 'Organization unavailable'],
  [409, 'already belong to another organization'],
  [422, 'Check your organization details'],
  [429, 'Too many requests'],
  [500, 'could not confirm the update'],
] as const)(
  'shows safe feedback for HTTP %i without retrying or marking the change saved',
  async (status, expected) => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(profile())
      .mockResolvedValueOnce(Response.json({ error: { message: 'private detail' } }, { status }));
    vi.stubGlobal('fetch', fetch);

    const result = await updateOrganization(id, actor, form({ registrationNumber: 'RC-101' }));
    expect(result).toEqual({ error: expect.stringContaining(expected) });
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(revalidatePath).not.toHaveBeenCalled();
  },
);

test('redirects to sign-in if the update request receives HTTP 401', async () => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(profile())
      .mockResolvedValueOnce(new Response(null, { status: 401 })),
  );
  await expect(updateOrganization(id, actor, form({ legalName: 'New name' }))).rejects.toThrow(
    '/sign-in?expired=1',
  );
});
