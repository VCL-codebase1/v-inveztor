import { z } from 'zod';
import type { createInveztorClient } from './index';

export type EmailRequestFeedback = { error?: string; received?: boolean };

export function requestVerificationEmail(
  form: FormData,
  identityClient: () => ReturnType<typeof createInveztorClient>,
) {
  return requestEmail(
    form,
    identityClient,
    '/auth/resend-verification',
    'Verification requests are currently unavailable.',
  );
}

export function requestPasswordResetEmail(
  form: FormData,
  identityClient: () => ReturnType<typeof createInveztorClient>,
) {
  return requestEmail(
    form,
    identityClient,
    '/auth/forgot-password',
    'Password reset requests are currently unavailable.',
  );
}

async function requestEmail(
  form: FormData,
  identityClient: () => ReturnType<typeof createInveztorClient>,
  endpoint: '/auth/resend-verification' | '/auth/forgot-password',
  disabledMessage: string,
): Promise<EmailRequestFeedback> {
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
    if (response.status === 429)
      return { error: 'Too many requests. Wait a moment and try again.' };
  } catch {
    // Intake might have accepted the request before the response was lost.
  }
  return { error: 'We could not confirm your request. Wait a moment before trying again.' };
}
