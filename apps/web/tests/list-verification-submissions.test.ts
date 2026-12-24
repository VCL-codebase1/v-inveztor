import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { listVerificationSubmissions } from '../src/features/verification/queries';

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test.each([undefined, 'opaque+cursor/value='])(
  'loads only the requested page with the signed-in bearer and no cache (%s)',
  async (cursor) => {
    const data = {
      submissions: [
        { id: 'personal-submission', subjectType: 'user', status: 'submitted' },
        { id: 'organization-submission', subjectType: 'organization', status: 'under_review' },
      ],
      page: { hasMore: true, nextCursor: 'next+opaque/page=' },
    };
    const fetch = vi.fn(async (request: Request, options: RequestInit) => {
      expect(request.method).toBe('GET');
      const url = new URL(request.url);
      expect(url.pathname).toBe('/api/v1/verification/submissions');
      expect([...url.searchParams]).toEqual(cursor ? [['cursor', cursor]] : []);
      expect(request.headers.get('authorization')).toBe('Bearer test-access');
      expect(request.body).toBeNull();
      expect(options.cache).toBe('no-store');
      return Response.json({ success: true, data });
    });
    vi.stubGlobal('fetch', fetch);

    await expect(listVerificationSubmissions('test-access', cursor)).resolves.toEqual({
      result: data,
      status: 200,
    });
    expect(fetch).toHaveBeenCalledOnce();
  },
);

test('preserves an empty final page', async () => {
  const data = { submissions: [], page: { hasMore: false, nextCursor: null } };
  vi.stubGlobal('fetch', async () => Response.json({ success: true, data }));
  await expect(listVerificationSubmissions('test-access')).resolves.toEqual({
    result: data,
    status: 200,
  });
});

test.each([400, 401, 403, 404, 409, 422, 429, 500])(
  'returns HTTP %i without exposing the error body',
  async (status) => {
    vi.stubGlobal('fetch', async () =>
      Response.json({ error: { message: 'private backend detail' } }, { status }),
    );
    await expect(listVerificationSubmissions('test-access')).resolves.toEqual({
      result: undefined,
      status,
    });
  },
);

test('reports service unavailability when the request fails', async () => {
  vi.stubGlobal('fetch', async () => {
    throw new Error('Connection closed');
  });
  await expect(listVerificationSubmissions('test-access')).resolves.toEqual({ status: 503 });
});
