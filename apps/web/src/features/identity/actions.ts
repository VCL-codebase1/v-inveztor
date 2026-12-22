'use server';

import type { components } from '@v-inveztor/contracts';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { bearer, getProfile, identityClient } from '../../lib/identity';
import { clearSession, readSession, storeSession } from '../../lib/session';

type ProfileChanges = components['schemas']['UpdateUserRequest'];
type EditableProfile = Pick<
  components['schemas']['User'],
  'firstName' | 'lastName' | 'phoneNumber'
>;
type Feedback = { error?: string };
type ProfileFeedback = Feedback & { saved?: EditableProfile };

const unavailable = 'The service is unavailable. Try again.';
const throttled = 'Too many requests. Wait a moment and try again.';

export async function signIn(form: FormData): Promise<Feedback> {
  const email = form.get('email');
  const password = form.get('password');
  if (
    typeof email !== 'string' ||
    !z.email().safeParse(email.trim()).success ||
    typeof password !== 'string' ||
    !password
  ) {
    return { error: 'Enter your email address and password.' };
  }

  try {
    const { data, response } = await identityClient().POST('/auth/login', {
      body: { identifier: email.trim(), password },
    });
    if (!data?.success) {
      if (response.status === 401) return { error: 'The email address or password is incorrect.' };
      if (response.status === 403) return { error: 'Sign-in is currently unavailable.' };
      if (response.status === 429) return { error: throttled };
      if (response.status === 400 || response.status === 422)
        return { error: 'Check your email address and password.' };
      return { error: unavailable };
    }
    await storeSession(data.data);
  } catch {
    return { error: unavailable };
  }
  redirect('/profile');
}

export async function renewSession(): Promise<Feedback> {
  const { access, refresh } = await readSession();
  if (access) {
    const current = await getProfile(access);
    if (current.profile || current.status === 403) redirect('/profile');
    if (current.status !== 401) return { error: current.status === 429 ? throttled : unavailable };
  }
  if (!refresh) redirect('/sign-in?expired=1');

  let session: components['schemas']['AuthSession'] | undefined;
  try {
    const { data, response } = await identityClient().POST('/auth/refresh', {
      body: { refreshToken: refresh },
    });
    if (response.status === 429) return { error: throttled };
    session = data?.success ? data.data : undefined;
  } catch {
    // A lost response may follow a committed rotation. Do not retry the same token.
  }
  if (!session) {
    await clearSession();
    return { error: 'Your session could not be continued. Sign in again.' };
  }
  await storeSession(session);
  redirect('/profile');
}

export async function signOut(): Promise<Feedback> {
  const { access } = await readSession();
  if (access) {
    try {
      const { response } = await identityClient().POST('/auth/logout', { headers: bearer(access) });
      if (![204, 401, 403].includes(response.status)) {
        return {
          error:
            response.status === 429 ? throttled : 'Sign-out could not be confirmed. Try again.',
        };
      }
    } catch {
      return { error: 'Sign-out could not be confirmed. Try again.' };
    }
  }
  await clearSession();
  redirect('/sign-in');
}

export async function saveProfile(form: FormData): Promise<ProfileFeedback> {
  const { access } = await readSession();
  if (!access) redirect('/sign-in?expired=1');

  const changes: ProfileChanges = {};
  for (const field of ['firstName', 'lastName', 'phoneNumber'] as const) {
    const value = form.get(field);
    if (value === null) continue;

    if (typeof value !== 'string' || /[\u0000\uD800-\uDFFF]/u.test(value)) {
      return { error: 'Remove invalid characters and try again.' };
    }
    if (field === 'phoneNumber') changes.phoneNumber = value.trim() || null;
    else {
      const name = value.trim();
      if (!name || Array.from(name).length > 100)
        return { error: 'Names must be 1 to 100 characters.' };
      changes[field] = name;
    }
  }
  if (Object.keys(changes).length === 0) return {};

  const current = await getProfile(access);
  if (current.status === 401) redirect('/sign-in?expired=1');
  if (current.status === 403) return { error: 'You do not have permission to edit this profile.' };
  if (!current.profile) return { error: current.status === 429 ? throttled : unavailable };
  if (current.profile.id !== form.get('profileId')) {
    return { error: 'The signed-in account has changed. Reload the page and try again.' };
  }

  let status: number;
  try {
    const result = await identityClient().PATCH('/users/me', {
      headers: bearer(access),
      body: changes,
    });
    if (result.data?.success) {
      const { firstName, lastName, phoneNumber } = result.data.data;
      return { saved: { firstName, lastName, phoneNumber } };
    }
    status = result.response.status;
  } catch {
    return { error: unavailable };
  }
  if (status === 401) redirect('/sign-in?expired=1');
  if (status === 403) return { error: 'You do not have permission to edit this profile.' };
  if (status === 400 || status === 422)
    return { error: 'Check your profile details and try again.' };
  if (status === 429) return { error: throttled };
  return { error: unavailable };
}
