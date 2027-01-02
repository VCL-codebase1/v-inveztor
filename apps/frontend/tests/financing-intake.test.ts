import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createFinancingApplication } from '../src/features/financing/create-action';
import type { FinancingIntakeSource } from '../src/features/financing/types';

const { readSession, getProfile } = vi.hoisted(() => ({
  readSession: vi.fn(),
  getProfile: vi.fn(),
}));
vi.mock('@v-inveztor/account/lib/session', () => ({ readSession }));
vi.mock('@v-inveztor/account/lib/identity', async (original) => ({
  ...(await original<typeof import('@v-inveztor/account/lib/identity')>()),
  getProfile,
}));
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(path);
  },
}));

const source: FinancingIntakeSource = {
  id: '12345678-1234-4123-8123-123456789012',
  organizationId: '22345678-1234-4123-8123-123456789012',
  productType: 'invoice_discounting',
  currency: 'USD',
};
const amount = '9007199254740993.0123';
const applicationId = '32345678-1234-4123-8123-123456789012';
const data = (overrides: Record<string, string> = {}) => {
  const form = new FormData();
  for (const [key, value] of Object.entries({
    requestedAmount: amount,
    purpose: 'Working capital',
    ...overrides,
  }))
    form.set(key, value);
  return form;
};

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
  readSession.mockResolvedValue({ access: 'test-access' });
  getProfile.mockResolvedValue({ profile: { id: 'user-1' }, status: 200 });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test.each(['invoice_discounting', 'purchase_order_financing'] as const)(
  'creates a %s draft from its bound source',
  async (productType) => {
    const tenorDays = productType === 'invoice_discounting' ? '30' : '';
    const request = vi.fn(async (req: Request, init: RequestInit) => {
      expect(req.method).toBe('POST');
      expect(new URL(req.url).pathname).toBe('/api/v1/financing-applications');
      expect(req.headers.get('authorization')).toBe('Bearer test-access');
      expect(init.cache).toBe('no-store');
      expect(await req.json()).toEqual({
        organizationId: source.organizationId,
        sourceResourceId: source.id,
        currency: source.currency,
        productType,
        purpose: 'Working capital',
        requestedAmount: amount,
        ...(tenorDays ? { tenorDays: 30 } : {}),
      });
      return Response.json({ success: true, data: { id: applicationId } }, { status: 201 });
    });
    vi.stubGlobal('fetch', request);
    const payload = data({
      tenorDays,
      sourceResourceId: 'foreign',
      organizationId: 'foreign',
      currency: 'NGN',
      productType: 'salary_financing',
    });
    await expect(
      createFinancingApplication({ ...source, productType }, 'user-1', {}, payload),
    ).resolves.toEqual({ applicationId });
    expect(request).toHaveBeenCalledOnce();
  },
);

const invalidInputs: Record<string, string>[] = [
  { requestedAmount: '0.0000' },
  { requestedAmount: '1e3' },
  { tenorDays: '3651' },
  { tenorDays: '1.5' },
  { purpose: 'x'.repeat(2001) },
];

test.each(invalidInputs)('rejects invalid input before calling the API (case %#)', async (form) => {
  const request = vi.fn();
  vi.stubGlobal('fetch', request);
  await expect(
    createFinancingApplication(source, 'user-1', {}, data(form)),
  ).resolves.toHaveProperty('error');
  expect(request).not.toHaveBeenCalled();
});

test.each([
  [403, 'do not have permission'],
  [404, 'Organization or financing source unavailable'],
  [409, 'already has an active financing application'],
  [422, 'source must still be submitted'],
  [429, 'Too many requests'],
])('handles HTTP %i without leaking error details or retrying', async (status, message) => {
  const request = vi.fn(async () =>
    Response.json({ error: { message: 'Internal details' } }, { status }),
  );
  vi.stubGlobal('fetch', request);
  await expect(createFinancingApplication(source, 'user-1', {}, data())).resolves.toMatchObject({
    error: expect.stringContaining(message),
  });
  expect(request).toHaveBeenCalledOnce();
});

test('rejects a stale form after the signed-in account changes', async () => {
  const request = vi.fn();
  vi.stubGlobal('fetch', request);
  await expect(
    createFinancingApplication(source, 'previous-user', {}, data()),
  ).resolves.toHaveProperty('error');
  expect(request).not.toHaveBeenCalled();
});
