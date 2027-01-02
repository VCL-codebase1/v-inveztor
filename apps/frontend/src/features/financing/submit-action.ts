'use server';

import { bearer, getProfile, identityClient } from '@v-inveztor/account/lib/identity';
import { readSession } from '@v-inveztor/account/lib/session';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

type Feedback = { error?: string };

export async function submitFinancingApplication(
  applicationId: string,
  profileId: string,
  _previous: Feedback,
  form: FormData,
): Promise<Feedback> {
  if (!z.uuid().safeParse(applicationId).success)
    return { error: 'Financing application unavailable.' };
  if (form.get('confirmSubmission') !== 'yes')
    return { error: 'Confirm that you want to submit this financing application.' };

  const { access } = await readSession();
  if (!access) redirect('/sign-in?expired=1');
  const { profile, status: profileStatus } = await getProfile(access);
  if (profileStatus === 401) redirect('/sign-in?expired=1');
  if (!profile || profile.id !== profileId)
    return {
      error: 'Could not confirm the account that opened this form. Reload the page and try again.',
    };

  const result = await identityClient()
    .POST('/financing-applications/{applicationId}/submit', {
      headers: bearer(access),
      params: { path: { applicationId } },
    })
    .catch(() => undefined);
  const status = result?.response.status;
  if (status === 202 && result?.data?.success) {
    const path = `/financing-applications/${applicationId}`;
    revalidatePath('/financing-applications');
    revalidatePath(path);
    redirect(path);
  }
  if (status === 401) redirect('/sign-in?expired=1');
  if (status === 403)
    return { error: 'You do not have permission to submit this financing application.' };
  if (status === 404) return { error: 'Financing application unavailable.' };
  if (status === 409)
    return {
      error: 'This financing application is no longer a draft. Reload to see its current status.',
    };
  if (status === 422)
    return {
      error:
        'Submission requires a purpose, an eligible source that is still submitted, and a positive amount within the source value in the same currency.',
    };
  if (status === 400) return { error: 'Check the financing application link and try again.' };
  if (status === 429) return { error: 'Too many requests. Wait a moment and try again.' };
  return {
    error:
      'Could not confirm submission. Reload the application to check its status before trying again.',
  };
}
