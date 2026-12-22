import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const { getCookie } = vi.hoisted(() => ({ getCookie: vi.fn() }));
vi.mock('next/headers', () => ({ cookies: async () => ({ get: getCookie }) }));
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(path);
  },
}));

import { inviteOrganizationMember } from '../src/features/organizations/actions';

const id = '10000000-0000-4000-8000-000000000001';
const actor = '10000000-0000-4000-8000-000000000002';
const profile = () => Response.json({ success: true, data: { id: actor } });
function form(fields: Record<string, string> = {}) {
  const data = new FormData();
  for (const [key, value] of Object.entries({
    email: ' viewer@example.test ',
    role: 'viewer',
    ...fields,
  }))
    data.set(key, value);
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

test.each(['admin', 'finance', 'member', 'viewer'])(
  'creates a pending invitation for role %s',
  async (role) => {
    const receipt = {
      email: 'viewer@example.test',
      status: 'pending',
      expiresAt: '2026-12-29T10:00:00Z',
    };
    const fetch = vi.fn(async (request: Request) => {
      expect(request.headers.get('authorization')).toBe('Bearer test-access');
      if (request.method === 'GET') return profile();
      expect(request.method).toBe('POST');
      expect(new URL(request.url).pathname).toBe(
        '/api/v1/organizations/' + id + '/members/invitations',
      );
      expect(await request.json()).toEqual({ email: receipt.email, role });
      return Response.json({ success: true, data: { id, role, ...receipt } }, { status: 201 });
    });
    vi.stubGlobal('fetch', fetch);
    await expect(
      inviteOrganizationMember(id, actor, form({ role, status: 'accepted' })),
    ).resolves.toEqual({ invitation: receipt });
    expect(fetch).toHaveBeenCalledTimes(2);
  },
);

test('rejects invalid targets, emails and unapproved roles before calling the API', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  await expect(
    inviteOrganizationMember(id, actor, form({ role: 'owner' })),
  ).resolves.toHaveProperty('error');
  await expect(
    inviteOrganizationMember(id, actor, form({ email: 'not an address' })),
  ).resolves.toHaveProperty('error');
  await expect(inviteOrganizationMember('bad-id', actor, form())).resolves.toHaveProperty('error');
  expect(fetch).not.toHaveBeenCalled();
});

test('requires a session and rejects a form from a different signed-in account', async () => {
  const fetch = vi.fn(async () => profile());
  vi.stubGlobal('fetch', fetch);
  getCookie.mockReturnValueOnce(undefined);
  await expect(inviteOrganizationMember(id, actor, form())).rejects.toThrow('/sign-in?expired=1');
  await expect(inviteOrganizationMember(id, id, form())).resolves.toHaveProperty(
    'error',
    expect.stringContaining('account has changed'),
  );
  expect(fetch).toHaveBeenCalledOnce();
});

test.each([
  [400, 'Check the email address'],
  [403, 'Only owners and admins'],
  [404, 'Organization unavailable'],
  [409, 'already has a membership or a pending invitation'],
  [422, 'Check the email address'],
  [429, 'Too many requests'],
  [500, 'could not confirm the invitation'],
] as const)('uses safe feedback for HTTP %i with no automatic retry', async (status, message) => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(profile())
    .mockResolvedValueOnce(Response.json({ error: { message: 'private details' } }, { status }));
  vi.stubGlobal('fetch', fetch);
  const result = await inviteOrganizationMember(id, actor, form());
  expect(result).toEqual({ error: expect.stringContaining(message) });
  expect(result.error).not.toContain('private details');
  expect(fetch).toHaveBeenCalledTimes(2);
});

test('redirects if the POST session has expired', async () => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(profile())
      .mockResolvedValueOnce(new Response(null, { status: 401 })),
  );
  await expect(inviteOrganizationMember(id, actor, form())).rejects.toThrow('/sign-in?expired=1');
});
