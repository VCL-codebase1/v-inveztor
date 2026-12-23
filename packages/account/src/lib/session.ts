import type { components } from '@v-inveztor/contracts';
import { cookies } from 'next/headers';

function sessionCookies() {
  const secure = process.env.NODE_ENV === 'production';
  const prefix = secure ? '__Host-' : '';
  return {
    accessCookie: `${prefix}inveztor-access`,
    refreshCookie: `${prefix}inveztor-refresh`,
    options: { path: '/', httpOnly: true, sameSite: 'lax', secure } as const,
  };
}

export async function readSession() {
  const { accessCookie, refreshCookie } = sessionCookies();
  const jar = await cookies();
  return { access: jar.get(accessCookie)?.value, refresh: jar.get(refreshCookie)?.value };
}

export async function storeSession(session: components['schemas']['AuthSession']) {
  const { accessCookie, refreshCookie, options } = sessionCookies();
  const jar = await cookies();
  jar.set(accessCookie, session.accessToken, { ...options, maxAge: session.expiresIn });
  jar.set(refreshCookie, session.refreshToken, options);
}

export async function clearSession() {
  const { accessCookie, refreshCookie, options } = sessionCookies();
  const jar = await cookies();
  jar.set(accessCookie, '', { ...options, maxAge: 0 });
  jar.set(refreshCookie, '', { ...options, maxAge: 0 });
}
