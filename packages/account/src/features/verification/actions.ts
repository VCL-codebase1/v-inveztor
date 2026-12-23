'use server';

import type { components } from '@v-inveztor/contracts';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { bearer, getProfile, identityClient } from '../../lib/identity';
import { readSession } from '../../lib/session';

type SubmissionRequest = components['schemas']['VerificationSubmissionRequest'];
type Submission = components['schemas']['VerificationSubmission'];
type Feedback = {
  error?: string;
  unconfirmed?: boolean;
  submission?: Pick<Submission, 'id' | 'status'>;
};

const inputSchema = z.object({
  verificationType: z.enum([
    'identity',
    'business',
    'address',
    'bank_account',
  ] satisfies SubmissionRequest['verificationType'][]),
  documentIds: z.array(z.uuid()).min(1),
  notes: z
    .string()
    .max(2000)
    .regex(/^[^\u0000\uD800-\uDFFF]*$/u)
    .optional(),
});

export async function submitVerification(
  profileId: string,
  organizationId: string | undefined,
  form: FormData,
): Promise<Feedback> {
  const { access } = await readSession();
  if (!access) redirect('/sign-in?expired=1');

  const unavailable = 'Verification subject unavailable.';
  if (organizationId !== undefined && !z.uuid().safeParse(organizationId).success) {
    return { error: unavailable };
  }
  const documentIds = form.get('documentIds');
  const notes = form.get('notes');
  const fields = inputSchema.safeParse({
    verificationType: form.get('verificationType'),
    documentIds:
      typeof documentIds === 'string'
        ? documentIds
            .split(/\r?\n/)
            .map((id) => id.trim())
            .filter(Boolean)
        : undefined,
    notes: notes === '' || notes === null ? undefined : notes,
  });
  const invalid = 'Select a verification type, enter valid document IDs, and check your notes.';
  if (!fields.success) return { error: invalid };

  const throttled = 'Too many requests. Wait a moment and try again.';
  const forbidden = 'You do not have permission to submit verification for this subject.';
  const { profile, status } = await getProfile(access);
  if (status === 401) redirect('/sign-in?expired=1');
  if (status === 403) return { error: forbidden };
  if (status === 429) return { error: throttled };
  if (!profile) return { error: 'Could not load your account. Try again.' };
  if (profile.id !== profileId) {
    return { error: 'The signed-in account has changed. Reload the page and try again.' };
  }

  const unconfirmed = {
    error: 'We could not confirm submission. Check whether it was received before trying again.',
    unconfirmed: true,
  };
  let responseStatus: number;
  try {
    const { data, response } = await identityClient().POST('/verification/submissions', {
      headers: bearer(access),
      body: {
        subjectType: organizationId ? 'organization' : 'user',
        subjectId: organizationId ?? profile.id,
        ...fields.data,
      },
    });
    responseStatus = response.status;
    if (responseStatus === 202 && data?.success && data.data) {
      return { submission: { id: data.data.id, status: data.data.status } };
    }
  } catch {
    return unconfirmed;
  }
  if (responseStatus === 400) return { error: invalid };
  if (responseStatus === 401) redirect('/sign-in?expired=1');
  if (responseStatus === 403) return { error: forbidden };
  if (responseStatus === 404) return { error: unavailable };
  if (responseStatus === 409) return { error: 'A verification of this type is already active.' };
  if (responseStatus === 422) {
    return { error: 'Use available document IDs that belong to this verification subject.' };
  }
  if (responseStatus === 429) return { error: throttled };
  return unconfirmed;
}
