import type { components } from '@v-inveztor/contracts';
import { z } from 'zod';
import type { createInveztorClient } from './index';

export const registrationUnconfirmed =
  'We could not confirm account creation. Try signing in before submitting again.';

export async function registerAccount(
  form: FormData,
  identityClient: () => ReturnType<typeof createInveztorClient>,
): Promise<{ error: string } | { session: components['schemas']['AuthSession'] }> {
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
      if (response.status === 429)
        return { error: 'Too many requests. Wait a moment and try again.' };
      return { error: registrationUnconfirmed };
    }
    return { session: data.data };
  } catch {
    return { error: registrationUnconfirmed };
  }
}
