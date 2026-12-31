import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { getBid, listInvoiceBids } from '../src/features/bids/queries';

const invoiceId = '12345678-1234-4123-8123-123456789012';
const bid = {
  id: '22345678-1234-4123-8123-123456789012',
  invoiceId,
  offeredAmount: '123456789012345.6789',
  discountRate: '3.1234',
};

beforeEach(() => vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1'));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test('lists bids through the contracted endpoint with a bearer and opaque cursor', async () => {
  const cursor = 'cursor+/=';
  const result = { bids: [bid], page: { hasMore: false, nextCursor: null } };
  vi.stubGlobal('fetch', async (request: Request, init: RequestInit) => {
    const url = new URL(request.url);
    expect(url.pathname).toBe(`/api/v1/invoices/${invoiceId}/bids`);
    expect([...url.searchParams]).toEqual([['cursor', cursor]]);
    expect(request.method).toBe('GET');
    expect(request.headers.get('authorization')).toBe('Bearer test-access');
    expect(init.cache).toBe('no-store');
    return Response.json({ success: true, data: result });
  });
  await expect(listInvoiceBids('test-access', invoiceId, cursor)).resolves.toEqual({
    result,
    status: 200,
  });
});

test('reads details directly and preserves decimal strings', async () => {
  vi.stubGlobal('fetch', async (request: Request) => {
    expect(new URL(request.url).pathname).toBe(`/api/v1/bids/${bid.id}`);
    expect(request.headers.get('authorization')).toBe('Bearer test-access');
    return Response.json({ success: true, data: bid });
  });
  await expect(getBid('test-access', bid.id)).resolves.toEqual({ result: bid, status: 200 });
});

test.each([400, 401, 403, 404, 429, 500])(
  'preserves HTTP %i and discards internal details',
  async (status) => {
    vi.stubGlobal('fetch', async () =>
      Response.json({ error: { message: 'internal detail' } }, { status }),
    );
    await expect(listInvoiceBids('test-access', invoiceId)).resolves.toEqual({
      result: undefined,
      status,
    });
    await expect(getBid('test-access', bid.id)).resolves.toEqual({ result: undefined, status });
  },
);
