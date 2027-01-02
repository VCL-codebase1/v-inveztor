import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  readSession: vi.fn(),
  getProfile: vi.fn(),
  revalidatePath: vi.fn(),
}));
vi.mock('@v-inveztor/account/lib/session', () => ({ readSession: mocks.readSession }));
vi.mock('@v-inveztor/account/lib/identity', async (original) => ({
  ...(await original<typeof import('@v-inveztor/account/lib/identity')>()),
  getProfile: mocks.getProfile,
}));
vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(path);
  },
}));

import { createInvoiceBid } from '../src/features/bids/create-bid';

const context = {
  invoiceId: '12345678-1234-4123-8123-123456789012',
  organizationId: '22345678-1234-4123-8123-123456789012',
  profileId: 'test-user',
  currency: 'NGN',
  issueDate: '2026-01-01',
  dueDate: '2026-02-01',
};
const key = '32345678-1234-4123-8123-123456789012';
const bidId = '42345678-1234-4123-8123-123456789012';
const valid = {
  offeredAmount: '123456789012345.6789',
  discountRate: '3.1234',
  idempotencyKey: key,
};

function form(overrides: Record<string, string> = {}) {
  const data = new FormData();
  for (const [field, value] of Object.entries({ ...valid, ...overrides })) data.set(field, value);
  return data;
}

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
  mocks.readSession.mockResolvedValue({ access: 'test-access' });
  mocks.getProfile.mockResolvedValue({ status: 200, profile: { id: context.profileId } });
  mocks.revalidatePath.mockClear();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test('replays the same command and key after losing the response', async () => {
  const request = vi.fn(async (req: Request) => {
    expect(req.method).toBe('POST');
    expect(new URL(req.url).pathname).toBe(`/api/v1/invoices/${context.invoiceId}/bids`);
    expect(req.headers.get('Authorization')).toBe('Bearer test-access');
    expect(req.headers.get('Idempotency-Key')).toBe(key);
    expect(await req.json()).toEqual({
      organizationId: context.organizationId,
      currency: 'NGN',
      offeredAmount: valid.offeredAmount,
      discountRate: valid.discountRate,
    });
    if (request.mock.calls.length === 1) throw new Error('Response lost');
    return Response.json({ success: true, data: { id: bidId } }, { status: 201 });
  });
  vi.stubGlobal('fetch', request);
  const command = form({ organizationId: 'ignored', currency: 'USD' });
  const first = await createInvoiceBid(context, {}, command);
  expect(first.retry).toBe(true);
  await expect(createInvoiceBid(context, first, command)).rejects.toThrow(`/bids/${bidId}`);
  expect(request).toHaveBeenCalledTimes(2);
  expect(mocks.revalidatePath).toHaveBeenCalledWith(`/invoices/${context.invoiceId}/bids`);
});

test.each([
  ['offeredAmount', '0.0000'],
  ['discountRate', '100.0001'],
  ['maturityDate', '2026-02-02'],
  ['idempotencyKey', 'short'],
])('rejects invalid %s before mutation', async (field, value) => {
  const request = vi.fn();
  vi.stubGlobal('fetch', request);
  await expect(createInvoiceBid(context, {}, form({ [field]: value }))).resolves.toHaveProperty(
    'error',
  );
  expect(request).not.toHaveBeenCalled();
});

test.each([403, 404, 409, 422, 429, 500])(
  'handles HTTP %i without disclosing backend details',
  async (status) => {
    const request = vi.fn(async () =>
      Response.json({ error: { message: 'private detail' } }, { status }),
    );
    vi.stubGlobal('fetch', request);
    const result = await createInvoiceBid(context, {}, form());
    expect(result.error).toBeTruthy();
    expect(result.error).not.toContain('private detail');
    expect(Boolean(result.retry)).toBe(status === 500);
    expect(request).toHaveBeenCalledOnce();
  },
);

test('rejects submission if the signed-in account changed', async () => {
  mocks.getProfile.mockResolvedValue({ status: 200, profile: { id: 'other-user' } });
  const request = vi.fn();
  vi.stubGlobal('fetch', request);
  await expect(createInvoiceBid(context, {}, form())).resolves.toHaveProperty('error');
  expect(request).not.toHaveBeenCalled();
});
