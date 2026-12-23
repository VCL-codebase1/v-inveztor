import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const { getCookie } = vi.hoisted(() => ({ getCookie: vi.fn() }));
vi.mock('next/headers', () => ({ cookies: async () => ({ get: getCookie }) }));
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(path);
  },
}));

import { createDocumentUploadIntent } from '../src/features/verification/upload-intent-actions';

const actor = '10000000-0000-4000-8000-000000000001';
const documentId = '10000000-0000-4000-8000-000000000002';
const profile = () => Response.json({ success: true, data: { id: actor } });
const metadata = {
  fileName: 'synthetic.pdf',
  contentType: 'application/pdf',
  sizeBytes: 25,
  purpose: 'kyc',
};

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
  getCookie.mockReset().mockReturnValue({ value: 'test-access' });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test.each(['kyc', 'invoice', 'purchase_order', 'supporting_document'])(
  'sends only approved metadata for %s and returns a receipt without the upload URL or headers',
  async (purpose) => {
    const expiresAt = '2026-12-23T10:15:00Z';
    const fetch = vi.fn(async (request: Request) => {
      expect(request.headers.get('authorization')).toBe('Bearer test-access');
      if (request.method === 'GET') return profile();
      expect(request.method).toBe('POST');
      expect(new URL(request.url).pathname).toBe('/api/v1/verification/document-upload-intents');
      expect(await request.json()).toEqual({ ...metadata, purpose });
      return Response.json(
        {
          success: true,
          data: {
            documentId,
            expiresAt,
            uploadUrl: 'https://uploads.example.test/synthetic',
            requiredHeaders: { 'Content-Type': metadata.contentType },
          },
        },
        { status: 201 },
      );
    });
    vi.stubGlobal('fetch', fetch);
    await expect(
      createDocumentUploadIntent(actor, {
        ...metadata,
        purpose,
        file: 'synthetic bytes',
        organizationId: documentId,
      }),
    ).resolves.toEqual({ intent: { documentId, expiresAt } });
    expect(fetch).toHaveBeenCalledTimes(2);
  },
);

test('validates metadata before calling the API', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  for (const input of [
    { ...metadata, fileName: 'a'.repeat(256) },
    { ...metadata, sizeBytes: 0 },
    { ...metadata, sizeBytes: 1.5 },
    { ...metadata, contentType: 'invalid\r\n' },
    { ...metadata, purpose: 'unapproved' },
  ]) {
    await expect(createDocumentUploadIntent(actor, input)).resolves.toHaveProperty('error');
  }
  expect(fetch).not.toHaveBeenCalled();
});

test('rejects stale forms and requires a session', async () => {
  const fetch = vi.fn(async () => profile());
  vi.stubGlobal('fetch', fetch);
  getCookie.mockReturnValueOnce(undefined);
  await expect(createDocumentUploadIntent(actor, metadata)).rejects.toThrow('/sign-in?expired=1');
  await expect(createDocumentUploadIntent(documentId, metadata)).resolves.toHaveProperty(
    'error',
    'The signed-in account has changed. Reload the page and try again.',
  );
  expect(fetch).toHaveBeenCalledTimes(1);
});

test.each([
  [400, 'Select a nonempty file with a name of up to 255 characters and choose a purpose.'],
  [403, 'You do not have permission to create an upload intent.'],
  [404, 'Upload intent creation is unavailable.'],
  [409, 'An upload intent could not be created because of a conflict.'],
  [422, 'Select a nonempty file with a name of up to 255 characters and choose a purpose.'],
  [429, 'Too many requests. Wait a moment and try again.'],
])('preserves HTTP %i feedback without automatic retry', async (status, error) => {
  const fetch = vi.fn(async (request: Request) =>
    request.method === 'GET'
      ? profile()
      : Response.json({ error: { message: 'private' } }, { status }),
  );
  vi.stubGlobal('fetch', fetch);
  await expect(createDocumentUploadIntent(actor, metadata)).resolves.toEqual({ error });
  expect(fetch).toHaveBeenCalledTimes(2);
});

test('redirects if the session expires during intent creation', async () => {
  vi.stubGlobal('fetch', async (request: Request) =>
    request.method === 'GET' ? profile() : Response.json({}, { status: 401 }),
  );
  await expect(createDocumentUploadIntent(actor, metadata)).rejects.toThrow('/sign-in?expired=1');
});

test.each(['transport', 'http'])(
  'reports an unconfirmed %s result without retrying',
  async (failure) => {
    const fetch = vi.fn(async (request: Request) => {
      if (request.method === 'GET') return profile();
      if (failure === 'transport') throw new Error('Connection closed');
      return Response.json({}, { status: 500 });
    });
    vi.stubGlobal('fetch', fetch);
    await expect(createDocumentUploadIntent(actor, metadata)).resolves.toEqual({
      error:
        'We could not confirm intent creation. Check whether it was created before trying again.',
      unconfirmed: true,
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  },
);
