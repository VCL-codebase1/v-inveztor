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

import { updateOrganizationMember } from '../src/features/organizations/actions';

const org = '10000000-0000-4000-8000-000000000001';
const actor = '10000000-0000-4000-8000-000000000002';
const member = '10000000-0000-4000-8000-000000000003';
const profile = () => Response.json({ success: true, data: { id: actor } });

function form(role = 'finance') {
  const data = new FormData();
  data.set('role', role);
  data.set('status', 'active');
  return data;
}

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
  getCookie.mockReset().mockReturnValue({ value: 'test-access' });
  revalidatePath.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test.each(['admin', 'finance', 'member', 'viewer'])(
  'saves a %s role and refreshes Team',
  async (role) => {
    const fetch = vi.fn(async (request: Request) => {
      expect(request.headers.get('authorization')).toBe('Bearer test-access');
      if (request.method === 'GET') return profile();
      expect(request.method).toBe('PATCH');
      expect(new URL(request.url).pathname).toBe(`/api/v1/organizations/${org}/members/${member}`);
      expect(await request.json()).toEqual({ role });
      return Response.json({ success: true, data: { id: member, role } });
    });
    vi.stubGlobal('fetch', fetch);

    await expect(updateOrganizationMember(org, member, actor, form(role))).resolves.toEqual({
      saved: true,
    });
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(revalidatePath).toHaveBeenCalledExactlyOnceWith(`/organizations/${org}/members`);
  },
);

test('rejects invalid path parameters and the owner role before calling the API', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  for (const [organizationId, memberId, role] of [
    ['invalid', member, 'finance'],
    [org, 'invalid', 'finance'],
    [org, member, 'owner'],
  ] as const) {
    await expect(
      updateOrganizationMember(organizationId, memberId, actor, form(role)),
    ).resolves.toHaveProperty('error');
  }
  expect(fetch).not.toHaveBeenCalled();
});

test('blocks a missing session and a form opened under a different account', async () => {
  const fetch = vi.fn(async () => profile());
  vi.stubGlobal('fetch', fetch);
  getCookie.mockReturnValueOnce(undefined);
  await expect(updateOrganizationMember(org, member, actor, form())).rejects.toThrow(
    '/sign-in?expired=1',
  );
  await expect(updateOrganizationMember(org, member, org, form())).resolves.toEqual({
    error: 'The signed-in account has changed. Reload the page and try again.',
  });
  expect(fetch).toHaveBeenCalledTimes(1);
});

test.each([
  [400, 'Select a valid role.'],
  [403, 'Only organization owners and admins can change member roles.'],
  [404, 'Team member unavailable.'],
  [409, 'An owner’s role cannot be changed.'],
  [422, 'Select a valid role.'],
  [429, 'Too many requests. Wait a moment and try again.'],
  [500, 'We could not confirm the role change. Reload Team before trying again.'],
])('shows suitable feedback for %i without refreshing or retrying', async (status, error) => {
  const fetch = vi.fn(async (request: Request) =>
    request.method === 'GET' ? profile() : Response.json({ success: false }, { status }),
  );
  vi.stubGlobal('fetch', fetch);
  await expect(updateOrganizationMember(org, member, actor, form())).resolves.toEqual({ error });
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(revalidatePath).not.toHaveBeenCalled();
});

test('redirects to sign-in if the API rejects the session during the update', async () => {
  const fetch = vi.fn(async (request: Request) =>
    request.method === 'GET' ? profile() : Response.json({}, { status: 401 }),
  );
  vi.stubGlobal('fetch', fetch);
  await expect(updateOrganizationMember(org, member, actor, form())).rejects.toThrow(
    '/sign-in?expired=1',
  );
  expect(revalidatePath).not.toHaveBeenCalled();
});
