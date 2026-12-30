'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { bearer, identityClient } from '@v-inveztor/account/lib/identity';
import { readSession } from '@v-inveztor/account/lib/session';
import { requireDesignPreview } from './design-preview';

export async function markNotificationRead(_: string, form: FormData) {
  requireDesignPreview();
  const id = z.uuid().safeParse(form.get('notificationId'));
  if (!id.success) return 'Invalid notification.';
  const { access } = await readSession();
  if (!access) redirect('/sign-in');
  const res = await identityClient()
    .POST('/notifications/{notificationId}/read', {
      headers: bearer(access),
      params: { path: { notificationId: id.data } },
    })
    .catch(() => null);
  if (res?.response.status === 401) redirect('/sign-in?expired=1');
  if (!res?.data?.success) return 'Could not mark as read. Try again.';
  revalidatePath('/lpo/financier/notifications/api');
  return '';
}
