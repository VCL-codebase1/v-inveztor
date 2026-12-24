'use server';

import type { components } from '@v-inveztor/contracts';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { bearer, getProfile, identityClient } from '../../lib/identity';
import { readSession } from '../../lib/session';

type IntentRequest = components['schemas']['DocumentUploadIntentRequest'];
type Receipt = Pick<components['schemas']['DocumentUploadIntent'], 'documentId' | 'expiresAt'>;
type Feedback = { error?: string; unconfirmed?: boolean; intent?: Receipt };

const uploadMetadata = z.object({
  fileName: z
    .string()
    .min(1)
    .max(255)
    .regex(/^[^\u0000\uD800-\uDFFF]+$/u),
  contentType: z
    .string()
    .min(1)
    .regex(/^[^\u0000\r\n]+$/u),
  sizeBytes: z.number().int().positive(),
  purpose: z.enum([
    'kyc',
    'invoice',
    'purchase_order',
    'supporting_document',
  ] satisfies IntentRequest['purpose'][]),
}) satisfies z.ZodType<IntentRequest>;

export async function createDocumentUploadIntent(
  profileId: string,
  metadata: unknown,
): Promise<Feedback> {
  const { access } = await readSession();
  if (!access) redirect('/sign-in?expired=1');

  const fields = uploadMetadata.safeParse(metadata);
  const invalid =
    'Select a nonempty file with a name of up to 255 characters and choose a purpose.';
  if (!fields.success) return { error: invalid };

  const forbidden = 'You do not have permission to create an upload intent.';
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
    error:
      'We could not confirm intent creation. Check whether it was created before trying again.',
    unconfirmed: true,
  };
  let responseStatus: number;
  try {
    const { data, response } = await identityClient().POST(
      '/verification/document-upload-intents',
      {
        headers: bearer(access),
        body: fields.data,
      },
    );
    responseStatus = response.status;
    if (responseStatus === 201 && data?.success && data.data) {
      const { documentId, expiresAt } = data.data;
      return { intent: { documentId, expiresAt } };
    }
  } catch {
    return unconfirmed;
  }
  if (responseStatus === 400 || responseStatus === 422) return { error: invalid };
  if (responseStatus === 401) redirect('/sign-in?expired=1');
  if (responseStatus === 403) return { error: forbidden };
  if (responseStatus === 404) return { error: 'Upload intent creation is unavailable.' };
  if (responseStatus === 409)
    return { error: 'An upload intent could not be created because of a conflict.' };
  if (responseStatus === 429) return { error: throttled };
  return unconfirmed;
}
