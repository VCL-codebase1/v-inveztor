import type { components } from '@v-inveztor/contracts';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { getVerificationSubmission } from '../src/features/verification/queries';

const id = '10000000-0000-4000-8000-000000000001';

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test('loads one submission with the current bearer and no cache', async () => {
  const data = {
    id,
    subjectId: '10000000-0000-4000-8000-000000000002',
    subjectType: 'organization',
    verificationType: 'business',
    documentIds: ['10000000-0000-4000-8000-000000000003'],
    status: 'more_information_required',
    reviewReason: 'A clearer copy is required.',
    reasonCode: 'DOCUMENT_UNREADABLE',
    createdAt: '2026-12-21T12:00:00Z',
    updatedAt: '2026-12-22T12:00:00Z',
  } satisfies components['schemas']['VerificationSubmission'];
  const fetch = vi.fn(async (request: Request, options: RequestInit) => {
    expect(request.method).toBe('GET');
    expect(request.url).toBe(`http://127.0.0.1:3001/api/v1/verification/submissions/${id}`);
    expect(request.headers.get('authorization')).toBe('Bearer test-access');
    expect(request.body).toBeNull();
    expect(options.cache).toBe('no-store');
    return Response.json({ success: true, data });
  });
  vi.stubGlobal('fetch', fetch);

  await expect(getVerificationSubmission('test-access', id)).resolves.toEqual({
    result: data,
    status: 200,
  });
  expect(fetch).toHaveBeenCalledOnce();
});

test.each([400, 401, 403, 404, 409, 422, 429, 500])(
  'preserves HTTP %i without exposing backend error details',
  async (status) => {
    vi.stubGlobal('fetch', async () =>
      Response.json({ error: { message: 'private backend detail' } }, { status }),
    );
    await expect(getVerificationSubmission('test-access', id)).resolves.toEqual({
      status,
      result: undefined,
    });
  },
);

test('returns service unavailability on transport failure', async () => {
  vi.stubGlobal('fetch', async () => {
    throw new Error('Connection closed');
  });
  await expect(getVerificationSubmission('test-access', id)).resolves.toEqual({ status: 503 });
});
