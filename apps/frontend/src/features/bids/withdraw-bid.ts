'use server';

import { bearer, getProfile, identityClient } from '@v-inveztor/account/lib/identity';
import { readSession } from '@v-inveztor/account/lib/session';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

type Feedback = { error?: string };

const errors: Partial<Record<number, string>> = {
  400: 'The withdrawal request was invalid.',
  403: 'You do not have permission to withdraw this bid.',
  404: 'Bid unavailable.',
  409: 'This bid can no longer be withdrawn. Reload the bid to check its current status.',
  429: 'Too many requests. Wait a moment and try again.',
};
const unconfirmed = {
  error: 'We could not confirm withdrawal. Check the bid status or retry the same withdrawal.',
};

export async function withdrawBid(
  bidId: string,
  profileId: string,
  _previous: Feedback,
  form: FormData,
): Promise<Feedback> {
  const { access } = await readSession();
  if (!access) redirect('/sign-in?expired=1');
  if (form.get('confirmWithdrawal') !== 'yes')
    return { error: 'Confirm that you want to withdraw this bid.' };
  if (!z.uuid().safeParse(bidId).success) return { error: 'Bid unavailable.' };

  const { profile, status } = await getProfile(access);
  if (status === 401) redirect('/sign-in?expired=1');
  if (!profile || profile.id !== profileId) {
    return {
      error:
        'Could not confirm the account that opened this form. Reload the bid before trying again.',
    };
  }

  let result;
  try {
    result = await identityClient().POST('/bids/{bidId}/withdraw', {
      headers: bearer(access),
      params: { path: { bidId } },
    });
  } catch {
    return unconfirmed;
  }

  const statusCode = result.response.status;
  if (statusCode === 401) redirect('/sign-in?expired=1');
  if (statusCode === 200 && result.data?.success && result.data.data.status === 'withdrawn') {
    const path = `/bids/${bidId}`;
    revalidatePath(path);
    revalidatePath(`/invoices/${result.data.data.invoiceId}/bids`);
    redirect(path);
  }
  const error = errors[statusCode];
  return error ? { error } : unconfirmed;
}
