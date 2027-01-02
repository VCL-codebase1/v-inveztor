'use server';

import { bearer, getProfile, identityClient } from '@v-inveztor/account/lib/identity';
import { readSession } from '@v-inveztor/account/lib/session';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { invoiceAttachmentTypes } from '../invoices/document-types';
import { createRequest, updateRequest, type DraftFields } from './draft-fields';

type Feedback = { error?: string };
type Operation = 'create' | 'update' | 'submit';

async function orderSession(profileId: string) {
  const { access } = await readSession();
  if (!access) redirect('/sign-in?expired=1');
  const { profile, status } = await getProfile(access);
  if (status === 401) redirect('/sign-in?expired=1');
  if (!profile) return { error: 'Could not confirm your account. Reload the page and try again.' };
  if (profile.id !== profileId)
    return { error: 'The signed-in account changed. Reload the page and try again.' };
  return { access };
}

function failure(operation: Operation, status: number): Feedback {
  if (status === 401) redirect('/sign-in?expired=1');
  if (status === 403)
    return { error: 'You do not have permission to make this purchase order change.' };
  if (status === 404)
    return {
      error: operation === 'create' ? 'Organization unavailable.' : 'Purchase order unavailable.',
    };
  if (status === 409)
    return {
      error:
        operation === 'create'
          ? 'A purchase order with this number already exists for this organization.'
          : 'This purchase order is no longer a draft. Reload to see its current status.',
    };
  if (status === 429) return { error: 'Too many requests. Wait a moment and try again.' };
  if (status === 422 && operation === 'submit')
    return { error: 'Complete the purchase order details before submitting for review.' };
  if (status === 400 || status === 422)
    return { error: 'Check the purchase order details and try again.' };
  return { error: 'Could not confirm the change. Reload the purchase orders before trying again.' };
}

function openOrder(id: string) {
  const path = `/purchase-orders/${id}`;
  revalidatePath('/purchase-orders');
  revalidatePath(path);
  redirect(path);
}

export async function createPurchaseOrder(
  organizationId: string,
  profileId: string,
  _previous: Feedback,
  form: FormData,
): Promise<Feedback> {
  if (!z.uuid().safeParse(organizationId).success) return { error: 'Organization unavailable.' };
  const body = createRequest(organizationId, form);
  if (!body)
    return {
      error: 'Check the required fields, positive order value, currency code, and delivery date.',
    };

  const session = await orderSession(profileId);
  if ('error' in session) return { error: session.error };
  const result = await identityClient()
    .POST('/purchase-orders', {
      headers: bearer(session.access),
      body,
    })
    .catch(() => undefined);
  if (result?.response.status === 201 && result?.data?.success) openOrder(result.data.data.id);
  return failure('create', result?.response.status ?? 503);
}

export async function updatePurchaseOrder(
  purchaseOrderId: string,
  profileId: string,
  initial: DraftFields,
  _previous: Feedback,
  form: FormData,
): Promise<Feedback> {
  if (!z.uuid().safeParse(purchaseOrderId).success) return { error: 'Purchase order unavailable.' };
  const body = updateRequest(initial, form);
  if (typeof body === 'string') return { error: body };

  const session = await orderSession(profileId);
  if ('error' in session) return { error: session.error };
  const result = await identityClient()
    .PATCH('/purchase-orders/{purchaseOrderId}', {
      headers: bearer(session.access),
      params: { path: { purchaseOrderId } },
      body,
    })
    .catch(() => undefined);
  if (result?.response.status === 200 && result.data?.success) openOrder(purchaseOrderId);
  return failure('update', result?.response.status ?? 503);
}

export async function submitPurchaseOrder(
  purchaseOrderId: string,
  profileId: string,
  _previous: Feedback,
  form: FormData,
): Promise<Feedback> {
  if (!z.uuid().safeParse(purchaseOrderId).success) return { error: 'Purchase order unavailable.' };
  if (form.get('confirmSubmission') !== 'yes')
    return { error: 'Confirm that you want to submit the purchase order.' };

  const session = await orderSession(profileId);
  if ('error' in session) return { error: session.error };
  const result = await identityClient()
    .POST('/purchase-orders/{purchaseOrderId}/submit', {
      headers: bearer(session.access),
      params: { path: { purchaseOrderId } },
    })
    .catch(() => undefined);
  if (result?.response.status === 202 && result.data?.success) openOrder(purchaseOrderId);
  return failure('submit', result?.response.status ?? 503);
}

export async function attachPurchaseOrderDocument(
  purchaseOrderId: string,
  profileId: string,
  _previous: Feedback,
  form: FormData,
): Promise<Feedback & { success?: string }> {
  if (!z.uuid().safeParse(purchaseOrderId).success) return { error: 'Purchase order unavailable.' };
  const input = z
    .object({
      documentId: z.string().trim().pipe(z.uuid()),
      documentType: z.enum(invoiceAttachmentTypes),
    })
    .safeParse({ documentId: form.get('documentId'), documentType: form.get('documentType') });
  if (!input.success) return { error: 'Enter a valid document ID and select a document type.' };

  const session = await orderSession(profileId);
  if ('error' in session) return { error: session.error };
  const result = await identityClient()
    .POST('/purchase-orders/{purchaseOrderId}/documents', {
      headers: bearer(session.access),
      params: { path: { purchaseOrderId } },
      body: input.data,
    })
    .catch(() => undefined);
  const status = result?.response.status;
  if (status === 201 && result?.data?.success)
    return { success: 'Document attached to the purchase order.' };
  if (status === 404) return { error: 'Purchase order or document unavailable.' };
  if (status === 409)
    return {
      error: 'The purchase order is no longer a draft or this document is already attached.',
    };
  if (status === 422) return { error: 'This document is not available to attach.' };
  if (status === 400) return { error: 'Check the document ID and type.' };
  if (status === undefined || status >= 500)
    return {
      error: 'Could not confirm the attachment. Check the document ID before trying again.',
    };
  return failure('update', status);
}
