import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { listFinancingApplications } from '../src/features/financing/queries';

beforeEach(() => vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1'));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test('uses the signed-in tenant scope, exact amounts, and opaque pagination', async () => {
  const cursor = 'opaque+/=';
  const query = { status: 'draft', cursor, organizationId: 'foreign' };
  const result = {
    applications: [{ id: 'app', requestedAmount: '9007199254740993.0123', currency: 'NGN' }],
    page: { hasMore: true, nextCursor: 'next+/=' },
  };
  const fetch = vi.fn(async (request: Request, init: RequestInit) => {
    const url = new URL(request.url);
    expect(request.method).toBe('GET');
    expect(url.pathname).toBe('/api/v1/financing-applications');
    expect(Object.fromEntries(url.searchParams)).toEqual({ status: 'draft', cursor });
    expect(request.headers.get('authorization')).toBe('Bearer test-access');
    expect(init.cache).toBe('no-store');
    return Response.json({ success: true, data: result });
  });
  vi.stubGlobal('fetch', fetch);
  await expect(listFinancingApplications('test-access', query)).resolves.toEqual({
    status: 200,
    result,
  });
  expect(fetch).toHaveBeenCalledOnce();
});

test('preserves an authorized empty page', async () => {
  const result = { applications: [], page: { hasMore: false, nextCursor: null } };
  vi.stubGlobal('fetch', async (request: Request) => {
    expect(new URL(request.url).search).toBe('');
    return Response.json({ success: true, data: result });
  });
  await expect(listFinancingApplications('test-access', {})).resolves.toEqual({
    status: 200,
    result,
  });
});

test.each([400, 401, 403, 429, 500])(
  'preserves HTTP %i without exposing error details',
  async (status) => {
    vi.stubGlobal('fetch', async () =>
      Response.json({ error: { message: 'Internal detail' } }, { status }),
    );
    await expect(listFinancingApplications('test-access', {})).resolves.toEqual({
      status,
      result: undefined,
    });
  },
);
