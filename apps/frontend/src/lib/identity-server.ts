import { createInveztorClient } from '@v-inveztor/api-client';
import type { components } from '@v-inveztor/contracts';
import { cookies, headers } from 'next/headers';
import { accountDestination } from './sign-in-destination';

export function identityClient() {
  const baseUrl = process.env.API_BASE_URL;
  const url = baseUrl ? URL.parse(baseUrl) : null;
  if (
    !url ||
    !['http:', 'https:'].includes(url.protocol) ||
    url.pathname !== '/api/v1' ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error('Invalid server API base URL.');
  }
  return createInveztorClient(url.href, (request) =>
    fetch(request, { cache: 'no-store', signal: AbortSignal.timeout(8000), redirect: 'error' }),
  );
}

export async function storeAccountSession(session: components['schemas']['AuthSession']) {
  const destination = accountDestination(
    '/profile',
    (await headers()).get('host'),
    process.env.ACCOUNT_WEB_ORIGIN,
  );
  const secure = process.env.NODE_ENV === 'production';
  const prefix = secure ? '__Host-' : '';
  const options = { path: '/', sameSite: 'lax', httpOnly: true, secure } as const;
  const jar = await cookies();
  jar.set(`${prefix}inveztor-access`, session.accessToken, {
    ...options,
    maxAge: session.expiresIn,
  });
  jar.set(`${prefix}inveztor-refresh`, session.refreshToken, options);
  return destination;
}
