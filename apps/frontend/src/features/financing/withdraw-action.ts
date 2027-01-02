'use server';

import { bearer, getProfile, identityClient } from '@v-inveztor/account/lib/identity';
import { readSession } from '@v-inveztor/account/lib/session';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

type Feedback = { error?: string };

export async function withdrawFinancingApplication(
  applicationId: string,
  profileId: string,
  _previous: Feedback,
  form: FormData,
): Promise<Feedback> {
  if (!z.uuid().safeParse(applicationId).success)
    return { error: 'Financing application unavailable.' };
  if (form.get('confirmWithdrawal') !== 'yes')
    return { error: 'Confirm that you want to withdraw this financing application.' };

  const { access } = await readSession();
  if (!access) redirect('/sign-in?expired=1');
  const { profile, status: profileStatus } = await getProfile(access);
  if (profileStatus === 401) redirect('/sign-in?expired=1');
  if (!profile || profile.id !== profileId)
    return {
      error: 'Could not confirm the account that opened this form. Reload the page and try again.',
    };

  const result = await identityClient()
    .POST('/financing-applications/{applicationId}/withdraw', {
      headers: bearer(access),
      params: { path: { applicationId } },
    })
    .catch(() => undefined);
  const status = result?.response.status;
  if (status === 200 && result?.data?.success) {
    const path = `/financing-applications/${applicationId}`;
    revalidatePath('/financing-applications');
    revalidatePath(path);
    redirect(path);
  }
  if (status === 401) redirect('/sign-in?expired=1');
  if (status === 403)
    return { error: 'You do not have permission to withdraw this financing application.' };
  if (status === 404) return { error: 'Financing application unavailable.' };
  if (status === 409)
    return {
      error:
        'This financing application can no longer be withdrawn. Reload to see its current status.',
    };
  if (status === 422)
    return {
      error: 'The financing application could not be withdrawn in its current state.',
    };
  if (status === 400) return { error: 'Check the financing application link and try again.' };
  if (status === 429) return { error: 'Too many requests. Wait a moment and try again.' };
  return {
    error:
      'Could not confirm withdrawal. Reload the application to check its status before trying again.',
  };
}
