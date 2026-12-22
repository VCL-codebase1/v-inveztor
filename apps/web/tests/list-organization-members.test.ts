import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { listOrganizationMembers } from '../src/features/organizations/queries';

const id = '10000000-0000-4000-8000-000000000001';
beforeEach(() => vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1'));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test.each([undefined, 'opaque+cursor/value='])(
  'requests the organization team with cursor %s',
  async (cursor) => {
    const result = { members: [], page: { hasMore: true, nextCursor: 'next' } };
    const fetch = vi.fn(async (request: Request, options: RequestInit) => {
      const url = new URL(request.url);
      expect(request.method).toBe('GET');
      expect(url.pathname).toBe('/api/v1/organizations/' + id + '/members');
      expect([...url.searchParams]).toEqual(cursor ? [['cursor', cursor]] : []);
      expect(request.headers.get('authorization')).toBe('Bearer test-access');
      expect(options.cache).toBe('no-store');
      expect(await request.text()).toBe('');
      return Response.json({ success: true, data: result });
    });
    vi.stubGlobal('fetch', fetch);

    await expect(listOrganizationMembers('test-access', id, cursor)).resolves.toEqual({
      result,
      status: 200,
    });
    expect(fetch).toHaveBeenCalledOnce();
  },
);

test.each([400, 401, 403, 404, 429, 500])(
  'preserves HTTP %i without exposing backend errors',
  async (status) => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ error: { message: 'private detail' } }, { status })),
    );
    await expect(listOrganizationMembers('test-access', id)).resolves.toEqual({
      result: undefined,
      status,
    });
  },
);

test('returns an unavailable state on transport failure', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw new Error('transport error');
    }),
  );
  await expect(listOrganizationMembers('test-access', id)).resolves.toEqual({ status: 503 });
});
