import { afterEach, expect, test, vi } from 'vitest';
import { saveOrder } from '../src/lib/lpo-actions';
vi.mock('@v-inveztor/account/lib/session', () => ({
  readSession: async () => ({ access: 'sample' }),
}));
vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw Error(url);
  },
  notFound: () => {
    throw Error('not found');
  },
}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
const id = 'd228ba17-778c-4aab-9f25-63caaff3e2ba';
const editable = { buyerName: 'Buyer', supplierName: 'Supplier' };
const create = {
  ...editable,
  organizationId: id,
  orderValue: '1000.5000',
  currency: 'NGN',
  issueDate: '2026-12-01',
  purchaseOrderNumber: 'PO-01',
};
const attached = { documentId: id, documentType: 'purchase_order' };
function setup() {
  vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
  vi.stubEnv('NODE_ENV', 'development');
  vi.stubEnv('FRONTEND_DESIGN_PREVIEW', '1');
  const fetcher = vi.fn(async (req: Request) =>
    Response.json(
      { success: true, data: { id } },
      { status: req.method === 'PATCH' ? 200 : req.url.endsWith('/submit') ? 202 : 201 },
    ),
  );
  vi.stubGlobal('fetch', fetcher);
  return fetcher;
}
test.each([
  ['create', 'POST', '', create],
  ['update', 'PATCH', '/' + id, editable],
  ['attach', 'POST', '/' + id + '/documents', attached],
  ['submit', 'POST', '/' + id + '/submit', undefined],
] as const)('sends only contract fields for %s', async (action, method, path, body) => {
  const fetcher = setup();
  const form = new FormData();
  for (const [k, v] of Object.entries({ id, action, ...body, previewOnly: 'ignored' }))
    form.set(k, v);
  const result = saveOrder('', form);
  if (action === 'attach') expect(await result).toBe('Document attached.');
  else await expect(result).rejects.toThrow('/lpo/purchase-orders/api?id=' + id);
  const request = fetcher.mock.calls[0]![0];
  expect(request.method).toBe(method);
  expect(new URL(request.url).pathname).toBe('/api/v1/purchase-orders' + path);
  expect(request.headers.get('Authorization')).toBe('Bearer sample');
  if (body) expect(await request.json()).toEqual(body);
  else expect(request.body).toBeNull();
});
test('blocks malformed IDs and disabled previews before calling the API', async () => {
  const fetcher = setup();
  const form = new FormData();
  form.set('action', 'submit');
  form.set('id', 'invalid');
  expect(await saveOrder('', form)).toMatch(/Check/);
  vi.stubEnv('FRONTEND_DESIGN_PREVIEW', '0');
  form.set('id', id);
  await expect(saveOrder('', form)).rejects.toThrow('not found');
  expect(fetcher).not.toHaveBeenCalled();
});

test('uses organization and currency from the submitted PO for financing', async () => {
  const fetcher = setup();
  fetcher.mockResolvedValueOnce(
    Response.json({
      success: true,
      data: { id, organizationId: id, currency: 'USD', status: 'submitted' },
    }),
  );
  const form = new FormData();
  for (const [key, value] of Object.entries({
    id,
    action: 'finance',
    currency: 'NGN',
    organizationId: 'other',
    purpose: 'Materials',
    tenorDays: '60',
    requestedAmount: '100.0001',
  }))
    form.set(key, value);
  await expect(saveOrder('', form)).rejects.toThrow('/lpo/financing/api');
  const request = fetcher.mock.calls[1]![0];
  expect(new URL(request.url).pathname).toBe('/api/v1/financing-applications');
  expect(await request.json()).toEqual({
    sourceResourceId: id,
    organizationId: id,
    currency: 'USD',
    purpose: 'Materials',
    tenorDays: 60,
    requestedAmount: '100.0001',
    productType: 'purchase_order_financing',
  });
});
test('does not submit an unrelated financing product', async () => {
  const fetcher = setup();
  fetcher.mockResolvedValueOnce(
    Response.json({
      success: true,
      data: { id, productType: 'invoice_factoring', status: 'draft' },
    }),
  );
  const form = new FormData();
  form.set('id', id);
  form.set('action', 'submitFinance');
  expect(await saveOrder('', form)).toMatch(/draft is required/);
  expect(fetcher).toHaveBeenCalledTimes(1);
});
