'use server';

import type { components } from '@v-inveztor/contracts';
import { revalidatePath } from 'next/cache';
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
const registrationUnconfirmed =
  'We could not confirm account creation. Try signing in before submitting again.';

export async function signUp(form: FormData): Promise<Feedback> {
  const firstName = form.get('firstName');
  const lastName = form.get('lastName');
  const email = form.get('email');
  const phoneNumber = form.get('phoneNumber');
  if (typeof firstName !== 'string' || typeof lastName !== 'string') {
    return { error: 'Enter your first and last name.' };
  }
  const password = form.get('password');

  if (
    [firstName, lastName].some(
      (name) =>
        !name.trim() || Array.from(name.trim()).length > 100 || /[\u0000\uD800-\uDFFF]/u.test(name),
    )
  ) {
    return { error: 'Enter a first and last name of 1 to 100 characters each.' };
  }
  if (typeof email !== 'string' || !z.email().safeParse(email.trim()).success) {
    return { error: 'Enter a valid email address.' };
  }
  if (
    phoneNumber !== null &&
    (typeof phoneNumber !== 'string' ||
      (phoneNumber.trim() && !/^\+[1-9][0-9]{1,14}$/u.test(phoneNumber.trim())))
  ) {
    return { error: 'Enter the phone number in international format, such as +2348012345678.' };
  }
  if (typeof password !== 'string' || Array.from(password).length < 12) {
    return { error: 'Use at least 12 characters for your password.' };
  }
  if (password !== form.get('confirmPassword')) return { error: 'Passwords must match.' };

  try {
    const { data, response } = await identityClient().POST('/auth/register', {
      body: {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        password,
        ...(phoneNumber?.trim() ? { phoneNumber: phoneNumber.trim() } : {}),
      },
    });
    if (response.status !== 201 || !data?.success) {
      if (response.status === 400 || response.status === 422)
        return { error: 'Check your account details and try again.' };
      if (response.status === 403) return { error: 'Account creation is currently unavailable.' };
      if (response.status === 409)
        return {
          error:
            'We could not create an account with those details. If you already have an account, try signing in.',
        };
      if (response.status === 429) return { error: throttled };
      return { error: registrationUnconfirmed };
    }
    await storeSession(data.data);
  } catch {
    return { error: registrationUnconfirmed };
  }
  redirect('/profile');
}

export async function verifyEmail(form: FormData): Promise<Feedback & { verified?: boolean }> {
  const token = form.get('token');
  if (typeof token !== 'string' || !token.trim()) {
    return { error: 'Enter your email verification token.' };
  }

  const unconfirmed = 'We could not confirm verification. Check your profile before trying again.';
  try {
    const { data, response } = await identityClient().POST('/auth/verify-email', {
      body: { token },
    });
    if (response.status === 200 && data?.success) return { verified: true };
    if ([400, 401, 404, 409, 422].includes(response.status)) {
      return { error: 'This verification token is invalid, expired, or already used.' };
    }
    if (response.status === 403) return { error: 'Email verification is currently unavailable.' };
    if (response.status === 429) return { error: throttled };
  } catch {
    // The server may have consumed the single-use token before the response was lost.
  }
  return { error: unconfirmed };
}

export async function resendVerification(form: FormData) {
  return requestEmail(
    form,
    '/auth/resend-verification',
    'Verification requests are currently unavailable.',
  );
}

export async function requestPasswordReset(form: FormData) {
  return requestEmail(
    form,
    '/auth/forgot-password',
    'Password reset requests are currently unavailable.',
  );
}

async function requestEmail(
  form: FormData,
  endpoint: '/auth/resend-verification' | '/auth/forgot-password',
  disabledMessage: string,
): Promise<Feedback & { received?: boolean }> {
  const email = form.get('email');
  if (typeof email !== 'string' || !z.email().safeParse(email.trim()).success) {
    return { error: 'Enter a valid email address.' };
  }

  try {
    const { data, response } = await identityClient().POST(endpoint, {
      body: { email: email.trim() },
    });
    if (response.status === 202 && data?.success) return { received: true };
    if (response.status === 400 || response.status === 422) {
      return { error: 'Check your email address and try again.' };
    }
    if (response.status === 403) return { error: disabledMessage };
    if (response.status === 429) return { error: throttled };
  } catch {
    // Intake might have accepted the request before the response was lost.
  }
  return { error: 'We could not confirm your request. Wait a moment before trying again.' };
}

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

export async function resetPassword(form: FormData): Promise<Feedback & { completed?: boolean }> {
  const token = form.get('token');
  const newPassword = form.get('newPassword');
  if (typeof token !== 'string' || !token.trim()) {
    return { error: 'Enter your password reset token.' };
  }
  if (typeof newPassword !== 'string' || Array.from(newPassword).length < 12) {
    return { error: 'Use at least 12 characters for your new password.' };
  }
  if (newPassword !== form.get('confirmPassword')) return { error: 'Passwords must match.' };

  try {
    const { data, response } = await identityClient().POST('/auth/reset-password', {
      body: { token, newPassword },
    });
    if (response.status === 200 && data?.success) return { completed: true };
    if (response.status === 400 || response.status === 422) {
      return { error: 'Check the reset token and new password.' };
    }
    if ([401, 404, 409].includes(response.status)) {
      return { error: 'This password reset token is invalid, expired, or already used.' };
    }
    if (response.status === 403) return { error: 'Password reset is currently unavailable.' };
    if (response.status === 429) return { error: throttled };
  } catch {
    // The reset might have succeeded before its single-use response was lost.
  }
  return { error: 'We could not confirm the reset. Try signing in with your new password first.' };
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

export async function revokeMySession(sessionId: string): Promise<Feedback> {
  const { access } = await readSession();
  if (!access) redirect('/sign-in?expired=1');
  if (!z.uuid().safeParse(sessionId).success) return { error: 'This session is invalid.' };

  const unconfirmed = 'We could not confirm revocation. Refresh the list before trying again.';
  let status: number;
  try {
    const { response } = await identityClient().DELETE('/users/me/sessions/{sessionId}', {
      headers: bearer(access),
      params: { path: { sessionId } },
    });
    status = response.status;
  } catch {
    return { error: unconfirmed };
  }

  if (status === 204) {
    revalidatePath('/profile/sessions');
    return {};
  }
  if (status === 401) redirect('/sign-in?expired=1');
  if (status === 403) return { error: 'You do not have permission to revoke this session.' };
  if (status === 404 || status === 409) {
    revalidatePath('/profile/sessions');
    return { error: 'This session is no longer active.' };
  }
  if (status === 400 || status === 422) return { error: 'This session is invalid.' };
  if (status === 429) return { error: throttled };
  return { error: unconfirmed };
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
      if (!name.trim() || Array.from(name.trim()).length > 100)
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
