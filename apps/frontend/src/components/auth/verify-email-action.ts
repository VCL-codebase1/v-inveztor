'use server';

import {
  verifyEmailToken,
  type EmailVerificationFeedback,
} from '@v-inveztor/api-client/email-verification';
import { identityClient } from '../../lib/identity-server';

type VerificationState = EmailVerificationFeedback & { profileHref?: string };

export async function verifyEmail(
  _previous: VerificationState,
  form: FormData,
): Promise<VerificationState> {
  const result = await verifyEmailToken(form, identityClient);
  if (!result.verified) return result;
  return { verified: true, profileHref: '/profile' };
}
