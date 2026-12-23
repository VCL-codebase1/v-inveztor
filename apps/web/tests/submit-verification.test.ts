import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const { getCookie } = vi.hoisted(() => ({ getCookie: vi.fn() }));
vi.mock('next/headers', () => ({ cookies: async () => ({ get: getCookie }) }));
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(path);
  },
}));

import { submitVerification } from '../src/features/verification/actions';

const userId = '10000000-0000-4000-8000-000000000001';
const organizationId = '10000000-0000-4000-8000-000000000002';
const documentId = '10000000-0000-4000-8000-000000000003';
const otherDocumentId = '10000000-0000-4000-8000-000000000004';
const submissionId = '10000000-0000-4000-8000-000000000005';
const profile = () => Response.json({ success: true, data: { id: userId } });

function form(fields: Record<string, string> = {}) {
  const input = new FormData();
  for (const [key, value] of Object.entries({
    verificationType: 'identity',
    documentIds: documentId,
    ...fields,
  })) {
    input.set(key, value);
  }
  return input;
}

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
  getCookie.mockReset().mockReturnValue({ value: 'test-access' });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test.each([
  {
    scope: undefined,
    subjectType: 'user',
    subjectId: userId,
    verificationType: 'identity',
    notes: '',
  },
  {
    scope: organizationId,
    subjectType: 'organization',
    subjectId: organizationId,
    verificationType: 'business',
    notes: 'For review',
  },
])(
  'posts the approved payload for a $subjectType and returns the server receipt',
  async (subject) => {
    const fetch = vi.fn(async (request: Request) => {
      expect(request.headers.get('authorization')).toBe('Bearer test-access');
      if (request.method === 'GET') return profile();
      expect(request.method).toBe('POST');
      expect(new URL(request.url).pathname).toBe('/api/v1/verification/submissions');
      expect(await request.json()).toEqual({
        subjectType: subject.subjectType,
        subjectId: subject.subjectId,
        verificationType: subject.verificationType,
        documentIds: [documentId, otherDocumentId],
        ...(subject.notes ? { notes: subject.notes } : {}),
      });
      return Response.json(
        { success: true, data: { id: submissionId, status: 'submitted' } },
        { status: 202 },
      );
    });
    vi.stubGlobal('fetch', fetch);
    await expect(
      submitVerification(
        userId,
        subject.scope,
        form({
          documentIds: ` ${documentId}\r\n\r\n${otherDocumentId} `,
          verificationType: subject.verificationType,
          notes: subject.notes,
          subjectId: 'untrusted',
          status: 'approved',
        }),
      ),
    ).resolves.toEqual({ submission: { id: submissionId, status: 'submitted' } });
    expect(fetch).toHaveBeenCalledTimes(2);
  },
);

test('rejects an invalid subject, type, missing or malformed IDs, and oversized notes', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  await expect(submitVerification(userId, 'bad-id', form())).resolves.toHaveProperty('error');
  const invalidFields: Record<string, string>[] = [
    { verificationType: 'unapproved' },
    { documentIds: '   ' },
    { documentIds: 'invalid' },
    { notes: 'a'.repeat(2001) },
  ];
  for (const fields of invalidFields) {
    await expect(submitVerification(userId, undefined, form(fields))).resolves.toHaveProperty(
      'error',
    );
  }
  expect(fetch).not.toHaveBeenCalled();
});

test('requires an active session and rejects a form opened under a different account', async () => {
  const fetch = vi.fn(async () => profile());
  vi.stubGlobal('fetch', fetch);
  getCookie.mockReturnValueOnce(undefined);
  await expect(submitVerification(userId, undefined, form())).rejects.toThrow('/sign-in?expired=1');
  await expect(submitVerification(organizationId, undefined, form())).resolves.toHaveProperty(
    'error',
    'The signed-in account has changed. Reload the page and try again.',
  );
  expect(fetch).toHaveBeenCalledTimes(1);
});

test.each([
  [400, 'Select a verification type, enter valid document IDs, and check your notes.'],
  [403, 'You do not have permission to submit verification for this subject.'],
  [404, 'Verification subject unavailable.'],
  [409, 'A verification of this type is already active.'],
  [422, 'Use available document IDs that belong to this verification subject.'],
  [429, 'Too many requests. Wait a moment and try again.'],
])('reports HTTP %i without retrying or exposing backend details', async (status, error) => {
  const fetch = vi.fn(async (request: Request) =>
    request.method === 'GET' ? profile() : Response.json({ privateMessage: 'hidden' }, { status }),
  );
  vi.stubGlobal('fetch', fetch);
  await expect(submitVerification(userId, organizationId, form())).resolves.toEqual({ error });
  expect(fetch).toHaveBeenCalledTimes(2);
});

test('redirects to sign-in when the submission returns 401', async () => {
  vi.stubGlobal('fetch', async (request: Request) =>
    request.method === 'GET' ? profile() : Response.json({}, { status: 401 }),
  );
  await expect(submitVerification(userId, undefined, form())).rejects.toThrow('/sign-in?expired=1');
});

test.each(['http', 'transport'])(
  'marks an ambiguous %s failure without retrying',
  async (failure) => {
    const fetch = vi.fn(async (request: Request) => {
      if (request.method === 'GET') return profile();
      if (failure === 'transport') throw new Error('Connection closed');
      return Response.json({}, { status: 500 });
    });
    vi.stubGlobal('fetch', fetch);
    await expect(submitVerification(userId, undefined, form())).resolves.toEqual({
      error: 'We could not confirm submission. Check whether it was received before trying again.',
      unconfirmed: true,
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  },
);
