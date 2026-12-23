import { z } from 'zod';
import type { createInveztorClient } from './index';

export const signInUnavailable = 'The service is unavailable. Try again.';

export async function authenticateAccount(
  form: FormData,
  createClient: () => ReturnType<typeof createInveztorClient>,
) {
  const email = form.get('email');
  const password = form.get('password');
  if (
    typeof email !== 'string' ||
    !z.email().safeParse(email.trim()).success ||
    typeof password !== 'string' ||
    !password
  ) {
    return { error: 'Enter your email address and password.' } as const;
  }

  try {
    const { data, response } = await createClient().POST('/auth/login', {
      body: { identifier: email.trim(), password },
    });
    if (response.status === 200 && data?.success) return { session: data.data };
    switch (response.status) {
      case 401:
        return { error: 'The email address or password is incorrect.' } as const;
      case 403:
        return { error: 'Sign-in is currently unavailable.' } as const;
      case 429:
        return { error: 'Too many requests. Wait a moment and try again.' } as const;
      case 400:
      case 422:
        return { error: 'Check your email address and password.' } as const;
    }
  } catch {
    // Transport errors may contain internal details.
  }
  return { error: signInUnavailable } as const;
}
