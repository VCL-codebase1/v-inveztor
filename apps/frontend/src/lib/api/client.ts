import createClient, { type Middleware } from 'openapi-fetch';
import { ApiError } from './errors';
import { session } from './session';
import type { components, paths } from '@v-inveztor/contracts';

const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3001/api/v1';

/** Routes the contract marks `security: []`; never send a bearer token to them. */
const PUBLIC_PATHS = [
  '/health',
  '/auth/register',
  '/auth/login',
  '/auth/refresh',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/verify-email',
  '/auth/resend-verification',
];

const isPublic = (pathname: string) => PUBLIC_PATHS.some((p) => pathname.endsWith(p));

const requestId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : String(Date.now());

/** Unique per intended command (contract: 16-128 chars). Reuse the same key when retrying the same command. */
export const newIdempotencyKey = requestId;

const middleware: Middleware = {
  onRequest({ request }) {
    request.headers.set('X-Request-Id', requestId());
    const token = session.getAccessToken();
    if (token && !isPublic(new URL(request.url).pathname)) {
      request.headers.set('Authorization', `Bearer ${token}`);
    }
    return request;
  },
};

export const api = createClient<paths>({
  baseUrl,
  headers: { Accept: 'application/json' },
});
api.use(middleware);

type Envelope<D> = { success: true; data: D; meta: components['schemas']['Meta'] };
type Settled = { data?: unknown; error?: unknown; response: Response };

async function settle<R extends Settled>(op: () => Promise<R>): Promise<R> {
  try {
    return await op();
  } catch (cause) {
    throw ApiError.network(cause);
  }
}

let refreshing: Promise<boolean> | null = null;

/** Rotates the refresh token once even when several calls 401 together. */
export function refreshSession(): Promise<boolean> {
  refreshing ??= (async () => {
    const refreshToken = session.getRefreshToken();
    if (!refreshToken) return false;
    try {
      const { data } = await api.POST('/auth/refresh', { body: { refreshToken } });
      if (!data) {
        session.clear();
        return false;
      }
      session.set(data.data);
      return true;
    } catch {
      return false;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

function toError(r: Settled): ApiError {
  const body = r.error as components['schemas']['ErrorResponse'] | undefined;
  return body?.error
    ? ApiError.fromBody(r.response.status, body)
    : new ApiError(
        r.response.status,
        'unexpected_response',
        r.response.statusText || 'Unexpected response',
      );
}

/**
 * Runs a contract call and returns the envelope (`{ data, meta }`).
 * On a 401 it refreshes the session once and replays the call.
 * Throws `ApiError` for every non-2xx/transport failure.
 */
export async function callEnvelope<R extends Settled>(
  op: () => Promise<R>,
): Promise<NonNullable<R['data']>> {
  let result = await settle(op);
  if (result.response.status === 401 && session.getRefreshToken() && (await refreshSession())) {
    result = await settle(op);
  }
  if (result.response.status === 401) session.clear();
  if (result.error !== undefined || !result.response.ok) throw toError(result);
  return result.data as NonNullable<R['data']>;
}

/** Like `callEnvelope` but unwraps `data` for single-resource responses. */
export async function call<R extends Settled>(
  op: () => Promise<R>,
): Promise<NonNullable<R['data']> extends Envelope<infer D> ? D : never> {
  const body = (await callEnvelope(op)) as unknown as Envelope<never>;
  return body.data as never;
}

/** For 204 responses (logout, etc.). Throws on any failure. */
export async function callVoid<R extends Settled>(op: () => Promise<R>): Promise<void> {
  await callEnvelope(op);
}

export { ApiError };
