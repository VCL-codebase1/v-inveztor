'use server';

import {
  verifyEmailToken,
  type EmailVerificationFeedback,
} from '@v-inveztor/api-client/email-verification';
import { headers } from 'next/headers';
import { identityClient } from '../../lib/identity-server';
import { accountDestination } from '../../lib/sign-in-destination';

type VerificationState = EmailVerificationFeedback & { profileHref?: string };

export async function verifyEmail(
  _previous: VerificationState,
  form: FormData,
): Promise<VerificationState> {
  const result = await verifyEmailToken(form, identityClient);
  if (!result.verified) return result;
  return {
    verified: true,
    profileHref: accountDestination(
      '/profile',
      (await headers()).get('host'),
      process.env.ACCOUNT_WEB_ORIGIN,
    ),
  };
}
