import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { listOrganizations } from '../src/features/organizations/queries';

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test.each([undefined, 'opaque+cursor/value='])(
  'lists organizations with cursor %s',
  async (cursor) => {
    const result = { organizations: [], page: { hasMore: false, nextCursor: null } };
    const fetch = vi.fn(async (request: Request, options: RequestInit) => {
      const url = new URL(request.url);
      expect(request.method).toBe('GET');
      expect(url.pathname).toBe('/api/v1/organizations');
      expect([...url.searchParams]).toEqual(cursor ? [['cursor', cursor]] : []);
      expect(request.headers.get('authorization')).toBe('Bearer test-credential');
      expect(options.cache).toBe('no-store');
      expect(await request.text()).toBe('');
      return Response.json({ success: true, data: result });
    });
    vi.stubGlobal('fetch', fetch);

    await expect(listOrganizations('test-credential', cursor)).resolves.toEqual({
      result,
      status: 200,
    });
    expect(fetch).toHaveBeenCalledOnce();
  },
);

test.each([400, 401, 403, 429, 500])(
  'preserves HTTP %i without exposing the API error body',
  async (status) => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ error: { message: 'private detail' } }, { status })),
    );

    await expect(listOrganizations('test-credential')).resolves.toEqual({
      result: undefined,
      status,
    });
  },
);

test('returns an unavailable state if the list request fails', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw new Error('request timed out');
    }),
  );

  await expect(listOrganizations('test-credential')).resolves.toEqual({ status: 503 });
});
