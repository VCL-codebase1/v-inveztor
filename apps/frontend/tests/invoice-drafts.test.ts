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
  attachInvoiceDocument,
  createInvoice,
  submitInvoice,
  updateInvoice,
} from '../src/features/invoices/actions';

const invoiceId = '12345678-1234-4123-8123-123456789012';
const organizationId = '22345678-1234-4123-8123-123456789012';
const initial = {
  debtorName: 'Debtor Company',
  debtorOrganizationId: '32345678-1234-4123-8123-123456789012',
  dueDate: '2026-02-01',
  description: 'Terms',
};
const base = {
  ...initial,
  debtorOrganizationId: '',
  description: '',
  invoiceNumber: 'INV-01',
  issueDate: '2026-01-01',
  faceValue: '123456789012345.6789',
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
      status < 300 ? { success: true, data: { id: invoiceId } } : { success: false },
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

test('creates a draft using an exact decimal and omits blank optional fields', async () => {
  const fetch = mockApi('POST', '/invoices', 201, {
    organizationId,
    invoiceNumber: base.invoiceNumber,
    debtorName: base.debtorName,
    issueDate: base.issueDate,
    dueDate: base.dueDate,
    currency: base.currency,
    faceValue: base.faceValue,
  });
  await expect(createInvoice(organizationId, 'user-1', {}, form(base))).rejects.toThrow(
    `/invoices/${invoiceId}`,
  );
  expect(fetch).toHaveBeenCalledOnce();
  expect(revalidatePath).toHaveBeenCalledWith('/invoices');
});

test('sends changed editable fields only and clears the debtor ID using null', async () => {
  const fetch = mockApi('PATCH', `/invoices/${invoiceId}`, 200, {
    debtorName: 'New Debtor',
    debtorOrganizationId: null,
  });
  await expect(
    updateInvoice(
      invoiceId,
      'user-1',
      initial,
      '2026-01-01',
      {},
      form({
        ...initial,
        debtorName: 'New Debtor',
        debtorOrganizationId: '',
        faceValue: '1',
      }),
    ),
  ).rejects.toThrow(`/invoices/${invoiceId}`);
  expect(fetch).toHaveBeenCalledOnce();
});

test('blocks invalid dates and unchanged edits before calling the API', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  await expect(
    createInvoice(organizationId, 'user-1', {}, form({ ...base, dueDate: '2025-01-01' })),
  ).resolves.toHaveProperty('error');
  await expect(
    updateInvoice(invoiceId, 'user-1', initial, '2026-01-01', {}, form(initial)),
  ).resolves.toMatchObject({ error: 'Change at least one field before saving.' });
  expect(fetch).not.toHaveBeenCalled();
});

test('requires confirmation and sends an empty submit request', async () => {
  const fetch = mockApi('POST', `/invoices/${invoiceId}/submit`, 202);
  await expect(submitInvoice(invoiceId, 'user-1', {}, form({}))).resolves.toHaveProperty('error');
  expect(fetch).not.toHaveBeenCalled();
  await expect(
    submitInvoice(invoiceId, 'user-1', {}, form({ confirmSubmission: 'yes' })),
  ).rejects.toThrow(`/invoices/${invoiceId}`);
  expect(fetch).toHaveBeenCalledOnce();
});

test('explains a submit conflict without retrying', async () => {
  const fetch = mockApi('POST', `/invoices/${invoiceId}/submit`, 409);
  await expect(
    submitInvoice(invoiceId, 'user-1', {}, form({ confirmSubmission: 'yes' })),
  ).resolves.toMatchObject({ error: expect.stringContaining('attached invoice document') });
  expect(fetch).toHaveBeenCalledOnce();
  expect(revalidatePath).not.toHaveBeenCalled();
});

test('does not mutate an invoice from a form opened under another account', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  await expect(
    submitInvoice(invoiceId, 'old-user', {}, form({ confirmSubmission: 'yes' })),
  ).resolves.toMatchObject({ error: expect.stringContaining('account changed') });
  expect(fetch).not.toHaveBeenCalled();
});

const attachment = { documentId: organizationId, documentType: 'invoice' };

test('attaches the existing ID as JSON and refreshes the invoice', async () => {
  const fetch = mockApi('POST', `/invoices/${invoiceId}/documents`, 201, attachment);
  await expect(attachInvoiceDocument(invoiceId, 'user-1', {}, form(attachment))).rejects.toThrow(
    `/invoices/${invoiceId}`,
  );
  expect(fetch).toHaveBeenCalledOnce();
  expect(revalidatePath).toHaveBeenCalledWith(`/invoices/${invoiceId}`);
});

test.each([
  [404, 'unavailable'],
  [409, 'already attached'],
  [422, 'not available to attach'],
])('shows controlled attachment feedback for %i', async (status, message) => {
  const fetch = mockApi('POST', `/invoices/${invoiceId}/documents`, status, attachment);
  await expect(attachInvoiceDocument(invoiceId, 'user-1', {}, form(attachment))).resolves.toEqual({
    error: expect.stringContaining(message),
  });
  expect(fetch).toHaveBeenCalledOnce();
});

test('rejects malformed IDs and unsupported document types without fetching', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  await expect(
    attachInvoiceDocument(invoiceId, 'user-1', {}, form({ ...attachment, documentId: 'invalid' })),
  ).resolves.toHaveProperty('error');
  await expect(
    attachInvoiceDocument(
      invoiceId,
      'user-1',
      {},
      form({ ...attachment, documentType: 'identity' }),
    ),
  ).resolves.toHaveProperty('error');
  expect(fetch).not.toHaveBeenCalled();
});
