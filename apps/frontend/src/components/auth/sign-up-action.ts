'use server';

import { registerAccount, registrationUnconfirmed } from '@v-inveztor/api-client/registration';
import { redirect } from 'next/navigation';
import { identityClient, storeAccountSession } from '../../lib/identity-server';

export async function signUp(
  _previous: { error?: string },
  form: FormData,
): Promise<{ error?: string }> {
  const result = await registerAccount(form, identityClient);
  if ('error' in result) return result;
  let destination: string;
  try {
    destination = await storeAccountSession(result.session);
  } catch {
    return { error: registrationUnconfirmed };
  }
  redirect(destination);
}
