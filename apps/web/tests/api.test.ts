import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { checkApiConnectivity } from '../src/lib/api';

beforeEach(() => vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1'));
afterEach(() => vi.unstubAllEnvs());

test('uses the contract client to call the approved health route', async () => {
  const fetch = vi.fn(async (input: RequestInfo | URL) => {
    const request = new Request(input);
    expect(request.method).toBe('GET');
    expect(request.url).toBe('http://127.0.0.1:3001/api/v1/health');
    return Response.json({
      success: true,
      data: { status: 'ok', timestamp: '2026-12-08T00:00:00Z' },
      meta: { requestId: 'unit-test' },
    });
  });
  await expect(checkApiConnectivity(fetch)).resolves.toBe(true);
  expect(fetch).toHaveBeenCalledOnce();
});

test('reports HTTP and transport failures without surfacing response details', async () => {
  await expect(checkApiConnectivity(async () => Response.json({}, { status: 503 }))).resolves.toBe(
    false,
  );
  await expect(
    checkApiConnectivity(async () => {
      throw new Error('network failure');
    }),
  ).resolves.toBe(false);
});

test('requires a server-side API base URL', async () => {
  vi.stubEnv('API_BASE_URL', 'https://example.com');
  await expect(checkApiConnectivity()).rejects.toThrow('API_BASE_URL');
});
