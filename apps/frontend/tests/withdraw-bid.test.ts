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

import { withdrawBid } from '../src/features/bids/withdraw-bid';

const bidId = '12345678-1234-4123-8123-123456789012';
const invoiceId = '22345678-1234-4123-8123-123456789012';

function confirm() {
  const form = new FormData();
  form.set('confirmWithdrawal', 'yes');
  return form;
}

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
  mocks.readSession.mockResolvedValue({ access: 'test-access' });
  mocks.getProfile.mockResolvedValue({ status: 200, profile: { id: 'user-1' } });
  mocks.revalidatePath.mockClear();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test('requires confirmation and a valid bid ID before sending the mutation', async () => {
  const request = vi.fn();
  vi.stubGlobal('fetch', request);
  await expect(withdrawBid(bidId, 'user-1', {}, new FormData())).resolves.toMatchObject({
    error: expect.stringContaining('Confirm'),
  });
  await expect(withdrawBid('invalid', 'user-1', {}, confirm())).resolves.toEqual({
    error: 'Bid unavailable.',
  });
  expect(request).not.toHaveBeenCalled();
});

test('posts with the session and no body or idempotency key, then refreshes both views', async () => {
  const request = vi.fn(async (req: Request) => {
    expect(req.method).toBe('POST');
    expect(new URL(req.url).pathname).toBe(`/api/v1/bids/${bidId}/withdraw`);
    expect(req.headers.get('Authorization')).toBe('Bearer test-access');
    expect(req.headers.has('Idempotency-Key')).toBe(false);
    expect(req.body).toBeNull();
    return Response.json({ success: true, data: { id: bidId, invoiceId, status: 'withdrawn' } });
  });
  vi.stubGlobal('fetch', request);
  await expect(withdrawBid(bidId, 'user-1', {}, confirm())).rejects.toThrow(`/bids/${bidId}`);
  expect(mocks.revalidatePath).toHaveBeenCalledWith(`/bids/${bidId}`);
  expect(mocks.revalidatePath).toHaveBeenCalledWith(`/invoices/${invoiceId}/bids`);
  expect(request).toHaveBeenCalledOnce();
});

test.each([
  [403, 'permission'],
  [404, 'Bid unavailable'],
  [409, 'no longer be withdrawn'],
  [429, 'Too many requests'],
  [500, 'could not confirm'],
])('handles HTTP %i without exposing backend details', async (status, message) => {
  const request = vi.fn(async () => Response.json({ message: 'private detail' }, { status }));
  vi.stubGlobal('fetch', request);
  await expect(withdrawBid(bidId, 'user-1', {}, confirm())).resolves.toEqual({
    error: expect.stringContaining(message),
  });
  expect(request).toHaveBeenCalledOnce();
  expect(mocks.revalidatePath).not.toHaveBeenCalled();
});

test('stops when the account changed while the confirmation was open', async () => {
  mocks.getProfile.mockResolvedValue({ status: 200, profile: { id: 'other-user' } });
  const request = vi.fn();
  vi.stubGlobal('fetch', request);
  await expect(withdrawBid(bidId, 'user-1', {}, confirm())).resolves.toHaveProperty('error');
  expect(request).not.toHaveBeenCalled();
});
