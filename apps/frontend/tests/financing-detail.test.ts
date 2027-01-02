import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { getFinancingApplication } from '../src/features/financing/queries';

const id = '12345678-1234-4123-8123-123456789012';

beforeEach(() => vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1'));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test('loads the selected application with an uncached bearer request and preserves contracted values', async () => {
  const application = {
    id,
    organizationId: '22345678-1234-4123-8123-123456789012',
    productType: 'purchase_order_financing',
    sourceResourceId: null,
    requestedAmount: '9007199254740993.0123',
    approvedAmount: null,
    currency: 'NGN',
    tenorDays: null,
    status: 'under_review',
    createdAt: '2026-01-01T12:00:00Z',
    updatedAt: '2026-01-02T12:00:00Z',
  };
  const request = vi.fn(async (req: Request, init: RequestInit) => {
    expect(req.method).toBe('GET');
    expect(req.url).toBe(`http://127.0.0.1:3001/api/v1/financing-applications/${id}`);
    expect(req.headers.get('authorization')).toBe('Bearer test-access');
    expect(init.cache).toBe('no-store');
    return Response.json({ success: true, data: application });
  });
  vi.stubGlobal('fetch', request);
  await expect(getFinancingApplication('test-access', id)).resolves.toEqual({
    status: 200,
    application,
  });
  expect(request).toHaveBeenCalledOnce();
});

test.each([400, 401, 403, 404, 429, 500])(
  'preserves HTTP %i without returning upstream error details',
  async (status) => {
    vi.stubGlobal('fetch', async () =>
      Response.json({ error: { message: 'Internal detail' } }, { status }),
    );
    await expect(getFinancingApplication('test-access', id)).resolves.toEqual({
      status,
      application: undefined,
    });
  },
);
