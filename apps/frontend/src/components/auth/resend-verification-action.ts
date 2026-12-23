'use server';

import {
  requestVerificationEmail,
  type EmailRequestFeedback,
} from '@v-inveztor/api-client/email-request';
import { identityClient } from '../../lib/identity-server';

export async function resendVerification(_previous: EmailRequestFeedback, form: FormData) {
  return requestVerificationEmail(form, identityClient);
}
