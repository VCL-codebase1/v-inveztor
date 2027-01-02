import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const { revalidatePath, readSession, getProfile } = vi.hoisted(() => ({
  revalidatePath: vi.fn(),
  readSession: vi.fn(),
  getProfile: vi.fn(),
}));

vi.mock('@v-inveztor/account/lib/session', () => ({ readSession }));
vi.mock('@v-inveztor/account/lib/identity', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@v-inveztor/account/lib/identity')>()),
  getProfile,
}));
vi.mock('next/cache', () => ({ revalidatePath }));
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(path);
  },
}));

import {
  attachPurchaseOrderDocument,
  createPurchaseOrder,
  submitPurchaseOrder,
  updatePurchaseOrder,
} from '../src/features/purchase-orders/actions';

const orderId = '12345678-1234-4123-8123-123456789012';
const organizationId = '22345678-1234-4123-8123-123456789012';
const initial = {
  supplierName: 'Supplier',
  buyerName: 'Buyer',
  expectedDeliveryDate: '',
  description: '',
  purchaseOrderNumber: 'PO-01',
  issueDate: '2026-01-01',
  orderValue: '123456789012345.6789',
  currency: 'USD',
};

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

function mockApi(method: string, path: string, status: number, body?: object) {
  const fetch = vi.fn(async (request: Request, init: RequestInit) => {
    expect(request.method).toBe(method);
    expect(new URL(request.url).pathname).toBe('/api/v1' + path);
    expect(request.headers.get('authorization')).toBe('Bearer test-access');
    expect(init.cache).toBe('no-store');
    if (body) expect(await request.json()).toEqual(body);
    else expect(request.body).toBeNull();
    return Response.json(
      status < 300 ? { success: true, data: { id: orderId } } : { success: false },
      { status },
    );
  });
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
  readSession.mockResolvedValue({ access: 'test-access' });
  getProfile.mockResolvedValue({ profile: { id: 'user-1' }, status: 200 });
  revalidatePath.mockClear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test('creates a draft with the exact decimal and omits empty optional fields', async () => {
  const request = mockApi('POST', '/purchase-orders', 201, {
    organizationId,
    purchaseOrderNumber: initial.purchaseOrderNumber,
    buyerName: initial.buyerName,
    supplierName: initial.supplierName,
    issueDate: initial.issueDate,
    orderValue: initial.orderValue,
    currency: initial.currency,
  });
  await expect(createPurchaseOrder(organizationId, 'user-1', {}, form(initial))).rejects.toThrow(
    `/purchase-orders/${orderId}`,
  );
  expect(request).toHaveBeenCalledOnce();
  expect(revalidatePath).toHaveBeenCalledWith('/purchase-orders');
});

test('patches only modified editable fields and ignores injected immutable fields', async () => {
  const request = mockApi('PATCH', `/purchase-orders/${orderId}`, 200, { buyerName: 'New buyer' });
  await expect(
    updatePurchaseOrder(
      orderId,
      'user-1',
      initial,
      {},
      form({
        ...initial,
        buyerName: 'New buyer',
        organizationId: 'other',
        orderValue: '1',
      }),
    ),
  ).rejects.toThrow(`/purchase-orders/${orderId}`);
  expect(request).toHaveBeenCalledOnce();
});

test('rejects an empty patch, clearing a stored delivery date, and a zero value', async () => {
  const request = vi.fn();
  vi.stubGlobal('fetch', request);
  await expect(
    updatePurchaseOrder(orderId, 'user-1', initial, {}, form(initial)),
  ).resolves.toHaveProperty('error');
  await expect(
    updatePurchaseOrder(
      orderId,
      'user-1',
      { ...initial, expectedDeliveryDate: '2026-02-01' },
      {},
      form(initial),
    ),
  ).resolves.toHaveProperty('error');
  await expect(
    createPurchaseOrder(organizationId, 'user-1', {}, form({ ...initial, orderValue: '0.0000' })),
  ).resolves.toHaveProperty('error');
  expect(request).not.toHaveBeenCalled();
});

test('requires confirmation and sends the bodyless submit request exactly once', async () => {
  const request = mockApi('POST', `/purchase-orders/${orderId}/submit`, 202);
  await expect(submitPurchaseOrder(orderId, 'user-1', {}, form({}))).resolves.toHaveProperty(
    'error',
  );
  expect(request).not.toHaveBeenCalled();
  await expect(
    submitPurchaseOrder(orderId, 'user-1', {}, form({ confirmSubmission: 'yes' })),
  ).rejects.toThrow(`/purchase-orders/${orderId}`);
  expect(request).toHaveBeenCalledOnce();
});

test.each([403, 404, 409, 422, 429])('reports submit HTTP %i without retrying', async (status) => {
  const request = mockApi('POST', `/purchase-orders/${orderId}/submit`, status);
  await expect(
    submitPurchaseOrder(orderId, 'user-1', {}, form({ confirmSubmission: 'yes' })),
  ).resolves.toHaveProperty('error');
  expect(request).toHaveBeenCalledOnce();
});

test('rejects a form opened under a different account', async () => {
  const request = vi.fn();
  vi.stubGlobal('fetch', request);
  await expect(
    submitPurchaseOrder(orderId, 'different-user', {}, form({ confirmSubmission: 'yes' })),
  ).resolves.toMatchObject({ error: expect.stringContaining('account changed') });
  expect(request).not.toHaveBeenCalled();
});

const documentId = '32345678-1234-4123-8123-123456789012';
const documentPath = `/purchase-orders/${orderId}/documents`;

test('attaches an existing ID with only the approved JSON fields', async () => {
  const request = mockApi('POST', documentPath, 201, { documentId, documentType: 'contract' });
  await expect(
    attachPurchaseOrderDocument(
      orderId,
      'user-1',
      {},
      form({
        documentId: ` ${documentId} `,
        documentType: 'contract',
        organizationId,
      }),
    ),
  ).resolves.toEqual({ success: 'Document attached to the purchase order.' });
  expect(request).toHaveBeenCalledOnce();
});

test('rejects invalid IDs and types without an API request', async () => {
  const request = vi.fn();
  vi.stubGlobal('fetch', request);
  for (const fields of [
    { documentId: 'invalid', documentType: 'contract' },
    { documentId, documentType: 'identity' },
  ]) {
    await expect(
      attachPurchaseOrderDocument(orderId, 'user-1', {}, form(fields)),
    ).resolves.toHaveProperty('error');
  }
  expect(request).not.toHaveBeenCalled();
});

test.each([
  [403, 'You do not have permission'],
  [404, 'Purchase order or document unavailable'],
  [409, 'already attached'],
  [422, 'not available to attach'],
  [429, 'Too many requests'],
])('handles attachment HTTP %i without retrying', async (status, message) => {
  const request = mockApi('POST', documentPath, status, {
    documentId,
    documentType: 'purchase_order',
  });
  await expect(
    attachPurchaseOrderDocument(
      orderId,
      'user-1',
      {},
      form({ documentId, documentType: 'purchase_order' }),
    ),
  ).resolves.toEqual({ error: expect.stringContaining(message) });
  expect(request).toHaveBeenCalledOnce();
});
