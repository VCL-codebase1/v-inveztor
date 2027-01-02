import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const { revalidatePath, readSession, getProfile } = vi.hoisted(() => ({
  revalidatePath: vi.fn(),
  readSession: vi.fn(),
  getProfile: vi.fn(),
}));

vi.mock('@v-inveztor/account/lib/session', () => ({ readSession }));
vi.mock('@v-inveztor/account/lib/identity', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@v-inveztor/account/lib/identity')>()),
  getProfile,
}));
vi.mock('next/cache', () => ({ revalidatePath }));
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(path);
  },
}));

import { withdrawFinancingApplication } from '../src/features/financing/withdraw-action';

const applicationId = '12345678-1234-4123-8123-123456789012';
function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

function mockApi(method: string, path: string, status: number, body?: object) {
  const fetch = vi.fn(async (request: Request, init: RequestInit) => {
    expect(request.method).toBe(method);
    expect(new URL(request.url).pathname).toBe('/api/v1' + path);
    expect(request.headers.get('authorization')).toBe('Bearer test-access');
    expect(init.cache).toBe('no-store');
    if (body) expect(await request.json()).toEqual(body);
    else expect(request.body).toBeNull();
    return Response.json(
      status < 300 ? { success: true, data: { id: applicationId } } : { success: false },
      { status },
    );
  });
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
  readSession.mockResolvedValue({ access: 'test-access' });
  getProfile.mockResolvedValue({ profile: { id: 'user-1' }, status: 200 });
  revalidatePath.mockClear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test('requires confirmation, sends a bodyless POST to the bound ID, and refreshes both views', async () => {
  const detail = `/financing-applications/${applicationId}`;
  const request = mockApi('POST', detail + '/withdraw', 200);
  await expect(
    withdrawFinancingApplication(applicationId, 'user-1', {}, form({})),
  ).resolves.toHaveProperty('error');
  expect(request).not.toHaveBeenCalled();
  await expect(
    withdrawFinancingApplication(
      applicationId,
      'user-1',
      {},
      form({
        confirmWithdrawal: 'yes',
        applicationId: 'foreign',
      }),
    ),
  ).rejects.toThrow(detail);
  // A previously confirmed form can receive the same successful response on retry.
  await expect(
    withdrawFinancingApplication(applicationId, 'user-1', {}, form({ confirmWithdrawal: 'yes' })),
  ).rejects.toThrow(detail);
  expect(request).toHaveBeenCalledTimes(2);
  expect(revalidatePath.mock.calls).toEqual([
    ['/financing-applications'],
    [detail],
    ['/financing-applications'],
    [detail],
  ]);
});

test.each([
  [400, 'Check the financing application link'],
  [403, 'do not have permission'],
  [404, 'Financing application unavailable'],
  [409, 'can no longer be withdrawn'],
  [422, 'could not be withdrawn in its current state'],
  [429, 'Too many requests'],
  [500, 'Could not confirm withdrawal'],
])('handles HTTP %i without retrying', async (status, message) => {
  const request = mockApi('POST', `/financing-applications/${applicationId}/withdraw`, status);
  await expect(
    withdrawFinancingApplication(applicationId, 'user-1', {}, form({ confirmWithdrawal: 'yes' })),
  ).resolves.toEqual({ error: expect.stringContaining(message) });
  expect(request).toHaveBeenCalledOnce();
  expect(revalidatePath).not.toHaveBeenCalled();
});

test('rejects stale account context and redirects on API session expiry', async () => {
  const request = mockApi('POST', `/financing-applications/${applicationId}/withdraw`, 401);
  const confirmed = form({ confirmWithdrawal: 'yes' });
  await expect(
    withdrawFinancingApplication(applicationId, 'different-user', {}, confirmed),
  ).resolves.toHaveProperty('error');
  expect(request).not.toHaveBeenCalled();
  await expect(
    withdrawFinancingApplication(applicationId, 'user-1', {}, confirmed),
  ).rejects.toThrow('/sign-in?expired=1');
});
