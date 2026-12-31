import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { listInvoiceDocuments } from '../src/features/invoices/document-queries';
import { getInvoice, listInvoices } from '../../../packages/account/src/features/invoices/queries';

const invoice = {
  id: '12345678-1234-4123-8123-123456789012',
  invoiceNumber: 'INV-42',
  faceValue: '123456789012345.6789',
  currency: 'USD',
  status: 'draft',
};

beforeEach(() => vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1'));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test('requests the signed-in invoice page with its opaque cursor and filter', async () => {
  const cursor = 'next+/page=';
  const invoiceList = { invoices: [invoice], page: { hasMore: false, nextCursor: null } };
  const request = vi.fn(async (req: Request, init: RequestInit) => {
    const url = new URL(req.url);
    expect(req.method).toBe('GET');
    expect(url.pathname).toBe('/api/v1/invoices');
    expect(url.searchParams.get('cursor')).toBe(cursor);
    expect(url.searchParams.get('status')).toBe('draft');
    expect(req.headers.get('authorization')).toBe('Bearer test-access');
    expect(init.cache).toBe('no-store');
    return Response.json({ success: true, data: invoiceList });
  });
  vi.stubGlobal('fetch', request);
  await expect(listInvoices('test-access', { cursor, status: 'draft' })).resolves.toEqual({
    invoiceList,
    status: 200,
  });
  expect(request).toHaveBeenCalledOnce();
});

test('loads a single invoice without coercing the amount', async () => {
  vi.stubGlobal('fetch', async (req: Request) => {
    expect(req.url).toBe(`http://127.0.0.1:3001/api/v1/invoices/${invoice.id}`);
    expect(req.method).toBe('GET');
    expect(req.headers.get('authorization')).toBe('Bearer test-access');
    return Response.json({ success: true, data: invoice });
  });
  await expect(getInvoice('test-access', invoice.id)).resolves.toEqual({ invoice, status: 200 });
});

test.each([400, 401, 403, 404, 429, 500])(
  'keeps HTTP %i without exposing backend details',
  async (status) => {
    vi.stubGlobal('fetch', async () =>
      Response.json({ error: { message: 'Internal detail' } }, { status }),
    );
    await expect(listInvoices('test-access', {})).resolves.toEqual({
      invoiceList: undefined,
      status,
    });
    await expect(getInvoice('test-access', invoice.id)).resolves.toEqual({
      invoice: undefined,
      status,
    });
  },
);

test('loads document metadata with the invoice ID and an opaque cursor', async () => {
  const result = { documents: [], page: { hasMore: false, nextCursor: null } };
  vi.stubGlobal('fetch', async (request: Request, init: RequestInit) => {
    const url = new URL(request.url);
    expect(request.method).toBe('GET');
    expect(url.pathname).toBe(`/api/v1/invoices/${invoice.id}/documents`);
    expect(url.searchParams.get('cursor')).toBe('page+/=');
    expect(request.headers.get('authorization')).toBe('Bearer test-access');
    expect(init.cache).toBe('no-store');
    return Response.json({ success: true, data: result });
  });
  await expect(listInvoiceDocuments('test-access', invoice.id, 'page+/=')).resolves.toEqual({
    result,
    status: 200,
  });
});

test('preserves concealment for an invoice with inaccessible documents', async () => {
  vi.stubGlobal('fetch', async () => Response.json({ success: false }, { status: 404 }));
  await expect(listInvoiceDocuments('test-access', invoice.id)).resolves.toEqual({
    result: undefined,
    status: 404,
  });
});
