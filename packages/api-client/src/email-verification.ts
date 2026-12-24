import type { createInveztorClient } from './index';

export type EmailVerificationFeedback = { error?: string; verified?: boolean };

export async function verifyEmailToken(
  form: FormData,
  identityClient: () => ReturnType<typeof createInveztorClient>,
): Promise<EmailVerificationFeedback> {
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
    if (response.status === 429)
      return { error: 'Too many requests. Wait a moment and try again.' };
  } catch {
    // The server may have consumed the single-use token before the response was lost.
  }
  return { error: unconfirmed };
}
