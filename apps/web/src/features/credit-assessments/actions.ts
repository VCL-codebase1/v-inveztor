'use server';

import type { components } from '@v-inveztor/contracts';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { bearer, getProfile, identityClient } from '../../lib/identity';
import { readSession } from '../../lib/session';

type Request = components['schemas']['CreditAssessmentRequest'];
type Assessment = components['schemas']['CreditAssessment'];
type Feedback = {
  error?: string;
  unconfirmed?: boolean;
  assessment?: Pick<Assessment, 'id' | 'purpose' | 'status'>;
};

const purposeSchema = z.enum([
  'invoice_financing',
  'purchase_order_financing',
  'rent_financing',
  'salary_financing',
] satisfies Request['purpose'][]);

export async function createCreditAssessment(
  profileId: string,
  organizationId: string | undefined,
  form: FormData,
): Promise<Feedback> {
  const { access } = await readSession();
  if (!access) redirect('/sign-in?expired=1');

  const unavailable = 'Assessment subject unavailable.';
  if (organizationId !== undefined && !z.uuid().safeParse(organizationId).success) {
    return { error: unavailable };
  }

  const purpose = purposeSchema.safeParse(form.get('purpose'));
  const invalid = 'Select a valid financing purpose.';
  if (!purpose.success) return { error: invalid };

  const forbidden = 'You do not have permission to request a credit assessment for this subject.';
  const throttled = 'Too many requests. Wait a moment and try again.';
  const { profile, status } = await getProfile(access);
  if (status === 401) redirect('/sign-in?expired=1');
  if (status === 403) return { error: forbidden };
  if (status === 429) return { error: throttled };
  if (!profile) return { error: 'Could not load your account. Try again.' };
  if (profile.id !== profileId) {
    return { error: 'The signed-in account has changed. Reload the page and try again.' };
  }

  const unconfirmed = {
    error: 'We could not confirm the request. Check whether it was received before trying again.',
    unconfirmed: true,
  };
  let responseStatus: number;
  try {
    const { data, response } = await identityClient().POST('/credit-assessments', {
      headers: bearer(access),
      body: {
        subjectType: organizationId ? 'organization' : 'user',
        subjectId: organizationId ?? profile.id,
        purpose: purpose.data,
      },
    });
    responseStatus = response.status;
    if (responseStatus === 202 && data?.success && data.data) {
      const { id, purpose, status } = data.data;
      return { assessment: { id, purpose, status } };
    }
  } catch {
    return unconfirmed;
  }
  if (responseStatus === 400) return { error: invalid };
  if (responseStatus === 401) redirect('/sign-in?expired=1');
  if (responseStatus === 403) return { error: forbidden };
  if (responseStatus === 404) return { error: unavailable };
  if (responseStatus === 409) {
    return { error: 'A credit assessment with this purpose is already active for this subject.' };
  }
  if (responseStatus === 422) return { error: 'The assessment request could not be accepted.' };
  if (responseStatus === 429) return { error: throttled };
  return unconfirmed;
}
