'use server';

import { createInveztorClient } from '@v-inveztor/api-client';
import { authenticateAccount, signInUnavailable } from '@v-inveztor/api-client/sign-in';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { accountDestination } from '../../lib/sign-in-destination';

function identityClient() {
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

export async function signIn(
  _previous: { error?: string },
  form: FormData,
): Promise<{ error?: string }> {
  const result = await authenticateAccount(form, identityClient);
  if (result.error) return { error: result.error };

  const destination = accountDestination(
    '/profile',
    (await headers()).get('host'),
    process.env.ACCOUNT_WEB_ORIGIN,
  );
  try {
    const secure = process.env.NODE_ENV === 'production';
    const prefix = secure ? '__Host-' : '';
    const options = { path: '/', sameSite: 'lax', httpOnly: true, secure } as const;
    const jar = await cookies();
    jar.set(`${prefix}inveztor-access`, result.session.accessToken, {
      ...options,
      maxAge: result.session.expiresIn,
    });
    jar.set(`${prefix}inveztor-refresh`, result.session.refreshToken, options);
  } catch {
    return { error: signInUnavailable };
  }
  redirect(destination);
}
