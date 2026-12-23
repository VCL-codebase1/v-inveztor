'use server';

import { authenticateAccount, signInUnavailable } from '@v-inveztor/api-client/sign-in';
import { redirect } from 'next/navigation';
import { identityClient, storeAccountSession } from '../../lib/identity-server';

export async function signIn(
  _previous: { error?: string },
  form: FormData,
): Promise<{ error?: string }> {
  const result = await authenticateAccount(form, identityClient);
  if (result.error) return { error: result.error };

  try {
    await storeAccountSession(result.session);
  } catch {
    return { error: signInUnavailable };
  }
  redirect('/profile');
}
