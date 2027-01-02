'use server';

import { bearer, getProfile, identityClient } from '@v-inveztor/account/lib/identity';
import { readSession } from '@v-inveztor/account/lib/session';
import type { components } from '@v-inveztor/contracts';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import type { FinancingIntakeSource, FinancingFeedback } from './types';

const fields = z.object({
  requestedAmount: z
    .string()
    .regex(/^(0|[1-9][0-9]*)(\.[0-9]{1,4})?$/)
    .refine((value) => /[1-9]/.test(value)),
  purpose: z.string().refine((value) => [...value].length <= 2000),
  tenor: z.union([z.literal(''), z.string().regex(/^\d+$/)]),
});

export async function createFinancingApplication(
  source: FinancingIntakeSource,
  profileId: string,
  _previous: FinancingFeedback,
  form: FormData,
): Promise<FinancingFeedback> {
  const parsed = fields.safeParse({
    requestedAmount: form.get('requestedAmount'),
    purpose: form.get('purpose'),
    tenor: form.get('tenorDays') ?? '',
  });
  if (!parsed.success)
    return {
      error:
        'Enter a positive amount with up to four decimal places, a purpose up to 2,000 characters, and an optional whole-day tenor.',
    };
  const { requestedAmount, purpose, tenor } = parsed.data;
  const tenorDays = tenor === '' ? undefined : Number(tenor);
  if (tenorDays !== undefined && (tenorDays < 1 || tenorDays > 3650))
    return { error: 'Tenor must be between 1 and 3,650 days.' };

  const { access } = await readSession();
  if (!access) redirect('/sign-in?expired=1');
  const { profile, status: profileStatus } = await getProfile(access);
  if (profileStatus === 401) redirect('/sign-in?expired=1');
  if (!profile || profile.id !== profileId)
    return {
      error: 'Could not confirm the account that opened this form. Reload the page and try again.',
    };

  const body: components['schemas']['CreateFinancingApplicationRequest'] = {
    organizationId: source.organizationId,
    sourceResourceId: source.id,
    productType: source.productType,
    currency: source.currency,
    requestedAmount,
    purpose,
    ...(tenorDays === undefined ? {} : { tenorDays }),
  };
  const result = await identityClient()
    .POST('/financing-applications', { headers: bearer(access), body })
    .catch(() => undefined);
  const status = result?.response.status;
  if (status === 201 && result?.data?.success) return { applicationId: result.data.data.id };
  if (status === 401) redirect('/sign-in?expired=1');
  if (status === 403)
    return {
      error: 'You do not have permission to create a financing application for this organization.',
    };
  if (status === 404) return { error: 'Organization or financing source unavailable.' };
  if (status === 409) return { error: 'This source already has an active financing application.' };
  if (status === 422)
    return {
      error:
        'The source must still be submitted and the requested amount must be within its value in the same currency. Check the source details and try again.',
    };
  if (status === 400) return { error: 'Check the financing application details and try again.' };
  if (status === 429) return { error: 'Too many requests. Wait a moment and try again.' };
  return {
    error: 'Could not confirm that the draft was created. Reload the source before trying again.',
  };
}
