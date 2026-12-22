import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const { getCookie, revalidatePath } = vi.hoisted(() => ({
  getCookie: vi.fn(),
  revalidatePath: vi.fn(),
}));
vi.mock('next/cache', () => ({ revalidatePath }));
vi.mock('next/headers', () => ({ cookies: async () => ({ get: getCookie }) }));
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(path);
  },
}));

import { removeOrganizationMember } from '../src/features/organizations/actions';

const org = '10000000-0000-4000-8000-000000000001';
const actor = '10000000-0000-4000-8000-000000000002';
const member = '10000000-0000-4000-8000-000000000003';
const profile = () => Response.json({ success: true, data: { id: actor } });

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
  getCookie.mockReset().mockReturnValue({ value: 'test-access' });
  revalidatePath.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test('sends the membership DELETE without a body and refreshes Team on 204', async () => {
  const fetch = vi.fn(async (request: Request) => {
    expect(request.headers.get('authorization')).toBe('Bearer test-access');
    if (request.method === 'GET') return profile();
    expect(request.method).toBe('DELETE');
    expect(new URL(request.url).pathname).toBe(`/api/v1/organizations/${org}/members/${member}`);
    expect(request.body).toBeNull();
    return new Response(null, { status: 204 });
  });
  vi.stubGlobal('fetch', fetch);
  await expect(removeOrganizationMember(org, member, actor)).resolves.toEqual({});
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(revalidatePath).toHaveBeenCalledExactlyOnceWith(`/organizations/${org}/members`);
});

test('rejects malformed organization and membership IDs before calling the API', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  for (const [organizationId, memberId] of [
    ['invalid', member],
    [org, 'invalid'],
  ] as const) {
    await expect(removeOrganizationMember(organizationId, memberId, actor)).resolves.toEqual({
      error: 'Team member unavailable.',
    });
  }
  expect(fetch).not.toHaveBeenCalled();
});

test('requires a session and blocks confirmation after an account change', async () => {
  const fetch = vi.fn(async () => profile());
  vi.stubGlobal('fetch', fetch);
  getCookie.mockReturnValueOnce(undefined);
  await expect(removeOrganizationMember(org, member, actor)).rejects.toThrow('/sign-in?expired=1');
  await expect(removeOrganizationMember(org, member, org)).resolves.toEqual({
    error: 'The signed-in account has changed. Reload the page and try again.',
  });
  expect(fetch).toHaveBeenCalledTimes(1);
});

test.each([
  [400, 'Team member unavailable.'],
  [403, 'Only organization owners and admins can remove members.'],
  [404, 'Team member unavailable.'],
  [409, 'An owner cannot be removed.'],
  [422, 'Team member unavailable.'],
  [429, 'Too many requests. Wait a moment and try again.'],
  [500, 'We could not confirm removal. Reload Team before trying again.'],
])('reports %i without refreshing or retrying', async (status, error) => {
  const fetch = vi.fn(async (request: Request) =>
    request.method === 'GET' ? profile() : Response.json({ success: false }, { status }),
  );
  vi.stubGlobal('fetch', fetch);
  await expect(removeOrganizationMember(org, member, actor)).resolves.toEqual({ error });
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(revalidatePath).not.toHaveBeenCalled();
});

test('redirects to sign-in if the session expires before the DELETE', async () => {
  vi.stubGlobal('fetch', async (request: Request) =>
    request.method === 'GET' ? profile() : Response.json({}, { status: 401 }),
  );
  await expect(removeOrganizationMember(org, member, actor)).rejects.toThrow('/sign-in?expired=1');
  expect(revalidatePath).not.toHaveBeenCalled();
});

test('reports an unconfirmed removal after transport failure without retrying', async () => {
  const fetch = vi.fn(async (request: Request) => {
    if (request.method === 'GET') return profile();
    throw new Error('Connection closed');
  });
  vi.stubGlobal('fetch', fetch);
  await expect(removeOrganizationMember(org, member, actor)).resolves.toEqual({
    error: 'We could not confirm removal. Reload Team before trying again.',
  });
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(revalidatePath).not.toHaveBeenCalled();
});
