import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { getOrganization } from '../src/features/organizations/queries';

const id = '10000000-0000-4000-8000-000000000001';

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test('loads organization details with the session credential and no cache', async () => {
  const result = {
    id,
    legalName: 'Example Partners',
    type: 'investor',
    status: 'pending_verification',
  };
  const fetch = vi.fn(async (request: Request, options: RequestInit) => {
    expect(request.method).toBe('GET');
    expect(new URL(request.url).pathname).toBe('/api/v1/organizations/' + id);
    expect(request.headers.get('authorization')).toBe('Bearer test-credential');
    expect(options.cache).toBe('no-store');
    expect(await request.text()).toBe('');
    return Response.json({ success: true, data: result });
  });
  vi.stubGlobal('fetch', fetch);

  await expect(getOrganization('test-credential', id)).resolves.toEqual({ result, status: 200 });
  expect(fetch).toHaveBeenCalledOnce();
});

test.each([400, 401, 403, 404, 429, 500])(
  'preserves HTTP %i without exposing backend error details',
  async (status) => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ error: { message: 'Internal detail' } }, { status })),
    );

    await expect(getOrganization('test-credential', id)).resolves.toEqual({
      result: undefined,
      status,
    });
  },
);

test('returns the unavailable state when the API cannot be reached', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw new Error('request timed out');
    }),
  );

  await expect(getOrganization('test-credential', id)).resolves.toEqual({ status: 503 });
});
