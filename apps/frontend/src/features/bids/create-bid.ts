'use server';

import { bearer, getProfile, identityClient } from '@v-inveztor/account/lib/identity';
import { readSession } from '@v-inveztor/account/lib/session';
import type { components } from '@v-inveztor/contracts';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

export type BidFeedback = { error?: string; retry?: boolean };

type Context = {
  invoiceId: string;
  organizationId: string;
  profileId: string;
  currency: string;
  issueDate: string;
  dueDate: string;
};

const bidFields = z.object({
  offeredAmount: z
    .string()
    .trim()
    .regex(/^(0|[1-9][0-9]*)(\.[0-9]{1,4})?$/)
    .refine((value) => /[1-9]/.test(value)),
  discountRate: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,4})?$/)
    .refine((value) => Number(value) <= 100),
  maturityDate: z.union([z.iso.date(), z.literal('')]),
  message: z
    .string()
    .trim()
    .refine((value) => [...value].length <= 1000),
  key: z.uuid(),
});

const uncertain: BidFeedback = {
  error:
    'We could not confirm the bid. Retry the same offer or check your bids before starting another.',
  retry: true,
};

const failures: Record<number, string> = {
  400: 'Check the bid details and try again.',
  401: 'Your session expired. Sign in and check your bids before starting another offer.',
  403: 'Only eligible members of an active investor organization can place this bid.',
  404: 'Invoice or investor organization unavailable.',
  409: 'This bid conflicts with the current invoice or an existing bid. Check your bids before trying again.',
  422: 'The offer could not be accepted. Check the bid details and invoice terms.',
  429: 'Too many requests. Wait a moment and try again.',
};

export async function createInvoiceBid(
  context: Context,
  previous: BidFeedback,
  form: FormData,
): Promise<BidFeedback> {
  const { invoiceId, organizationId, profileId, currency, issueDate, dueDate } = context;
  const { access } = await readSession();
  if (!access) return { error: failures[401], retry: previous.retry };
  if (
    !z.uuid().safeParse(invoiceId).success ||
    !z.uuid().safeParse(organizationId).success ||
    !/^[A-Z]{3}$/.test(currency)
  ) {
    return { error: failures[404], retry: previous.retry };
  }

  const parsed = bidFields.safeParse({
    offeredAmount: form.get('offeredAmount'),
    discountRate: form.get('discountRate'),
    maturityDate: form.get('maturityDate') ?? '',
    message: form.get('message') ?? '',
    key: form.get('idempotencyKey'),
  });
  if (!parsed.success) return { error: failures[400], retry: previous.retry };
  const { offeredAmount, discountRate, maturityDate, message, key } = parsed.data;
  if (maturityDate && (maturityDate < issueDate || maturityDate > dueDate)) {
    return {
      error: 'Maturity must be between the invoice issue date and due date.',
      retry: previous.retry,
    };
  }

  const account = await getProfile(access);
  if (account.status === 401) return { error: failures[401], retry: previous.retry };
  if (!account.profile || account.profile.id !== profileId) {
    return {
      error:
        'Could not confirm the account that opened this form. Check your bids before trying again.',
      retry: previous.retry,
    };
  }

  const body: components['schemas']['CreateBidRequest'] = {
    organizationId,
    offeredAmount,
    currency,
    discountRate,
    ...(maturityDate ? { maturityDate } : {}),
    ...(message ? { message } : {}),
  };
  let result;
  try {
    result = await identityClient().POST('/invoices/{invoiceId}/bids', {
      headers: bearer(access),
      params: { path: { invoiceId }, header: { 'Idempotency-Key': key } },
      body,
    });
  } catch {
    return uncertain;
  }

  const status = result.response.status;
  if (status === 201 && result.data?.success && z.uuid().safeParse(result.data.data.id).success) {
    revalidatePath(`/invoices/${invoiceId}/bids`);
    redirect(`/bids/${result.data.data.id}`);
  }
  const error = failures[status];
  return error ? { error, retry: previous.retry } : uncertain;
}
