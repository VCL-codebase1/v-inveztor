import { afterEach, beforeEach, test, vi, expect } from 'vitest';
import { loadInvestorRecords } from '../src/lib/lpo-investor';
import { markNotificationRead } from '../src/lib/lpo-notifications';
import { revalidatePath } from 'next/cache';
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@v-inveztor/account/lib/session', () => ({
  readSession: async () => ({ access: 'test' }),
}));
const request = vi.fn<(req: Request) => Promise<Response>>();
beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://127.0.0.1:3001/api/v1');
  vi.stubEnv('NODE_ENV', 'development');
  vi.stubEnv('FRONTEND_DESIGN_PREVIEW', '1');
  vi.stubGlobal('fetch', request);
  request.mockImplementation(async () => Response.json({ success: true, data: {} }));
});
afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
test.each([
  ['opportunities', 'investment-opportunities'],
  ['portfolio', 'investment-commitments'],
  ['kyc', 'verification/submissions'],
  ['documents', 'verification/submissions'],
] as const)('signed-in %s uses only supported filters', async (section, path) => {
  await loadInvestorRecords('test', section, 'opaque+/=');
  const req = request.mock.calls[0]![0];
  expect(req.headers.get('Authorization')).toBe('Bearer test');
  const url = new URL(req.url);
  expect(url.pathname).toBe('/api/v1/' + path);
  expect(url.searchParams.get('cursor')).toBe('opaque+/=');
  expect(url.searchParams.get('sourceType')).toBe(
    section === 'opportunities' ? 'purchase_order' : null,
  );
});
test('invalid notification IDs never reach the API', async () => {
  expect(await markNotificationRead('', new FormData())).toContain('Invalid');
  expect(request).not.toHaveBeenCalled();
});
test('marking a notification read uses the current session and refreshes the API page', async () => {
  const id = 'd228ba17-778c-4aab-9f25-63caaff3e2ba';
  const form = new FormData();
  form.set('notificationId', id);
  expect(await markNotificationRead('', form)).toBe('');
  const req = request.mock.calls[0]![0];
  expect(req.method).toBe('POST');
  expect(new URL(req.url).pathname).toBe('/api/v1/notifications/' + id + '/read');
  expect(req.headers.get('Authorization')).toBe('Bearer test');
  expect(revalidatePath).toHaveBeenCalledWith('/lpo/financier/notifications/api');
});
