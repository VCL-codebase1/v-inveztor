import { afterEach, expect, test, vi } from 'vitest';
import { getPurchaseOrder, listPurchaseOrders } from '../src/lib/lpo-orders';
import { money, orders } from '../src/components/lpo/orders';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
test('preview includes ten purchase orders and formats decimal money without rounding', () => {
  expect(orders).toHaveLength(10);
  expect(money('9007199254740993.0040')).toBe('₦9,007,199,254,740,993.0040');
});
test('lists signed-in purchase orders with a status filter, opaque cursor and no caching', async () => {
  vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
  const request = vi.fn<(req: Request, init: RequestInit) => Promise<Response>>(async () =>
    Response.json({
      success: true,
      data: {
        purchaseOrders: [
          {
            id: 'id',
            purchaseOrderNumber: 'PO-12',
            buyerName: 'Buyer',
            supplierName: 'Supplier',
            currency: 'USD',
            orderValue: '1200.5000',
            expectedDeliveryDate: '2026-11-09',
            status: 'under_review',
          },
        ],
        page: { hasMore: true, nextCursor: 'next' },
      },
    }),
  );
  vi.stubGlobal('fetch', request);
  expect(await listPurchaseOrders('preview', 'opaque+/=', 'under_review')).toMatchObject({
    status: 200,
    rows: [
      { number: 'PO-12', amount: 'USD 1,200.5000', status: 'Under review', due: '09/11/2026' },
    ],
    next: 'next',
  });
  const [req, init] = request.mock.calls[0]!;
  expect(req.headers.get('authorization')).toBe('Bearer preview');
  expect(new URL(req.url).pathname).toBe('/api/v1/purchase-orders');
  expect(req.method).toBe('GET');
  expect(Object.fromEntries(new URL(req.url).searchParams)).toEqual({
    cursor: 'opaque+/=',
    status: 'under_review',
  });
  expect(init.cache).toBe('no-store');
});
test('never substitutes sample orders on permission errors', async () => {
  vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
  vi.stubGlobal('fetch', async () => Response.json({ success: false }, { status: 403 }));
  expect(await listPurchaseOrders('preview')).toEqual({ status: 403 });
});
test('preserves an empty API order list for a verified vendor', async () => {
  vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
  vi.stubGlobal('fetch', async () =>
    Response.json({ success: true, data: { purchaseOrders: [], page: { hasMore: false } } }),
  );
  expect(await listPurchaseOrders('preview')).toEqual({ status: 200, rows: [], next: null });
});

test('requests only the selected order and keeps the API issue date', async () => {
  vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
  const id = 'd228ba17-778c-4aab-9f25-63caaff3e2ba';
  const request = vi.fn(async (req: Request) => {
    expect(req.headers.get('authorization')).toBe('Bearer test');
    expect(new URL(req.url).pathname).toBe('/api/v1/purchase-orders/' + id);
    return Response.json({ success: true, data: { id, issueDate: '2026-10-04' } });
  });
  vi.stubGlobal('fetch', request);
  expect(await getPurchaseOrder('test', id)).toEqual({
    status: 200,
    order: { id, issueDate: '2026-10-04' },
  });
});

test.each([400, 401, 403, 404, 429, 500])(
  'preserves HTTP %i for purchase order detail without returning backend error text',
  async (status) => {
    vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
    vi.stubGlobal('fetch', async () =>
      Response.json({ error: { message: 'Internal detail' } }, { status }),
    );
    await expect(getPurchaseOrder('test', 'd228ba17-778c-4aab-9f25-63caaff3e2ba')).resolves.toEqual(
      { status, order: undefined },
    );
  },
);
