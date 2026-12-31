'use server';

import { bearer, getProfile, identityClient } from '@v-inveztor/account/lib/identity';
import { readSession } from '@v-inveztor/account/lib/session';
import type { components } from '@v-inveztor/contracts';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { invoiceAttachmentTypes } from './document-types';
import type { DraftFields } from './draft-fields';

type Feedback = { error?: string };
type Operation = 'create' | 'update' | 'submit';

const limits = z.object({
  debtorName: z.string().trim().min(1).max(2000),
  debtorOrganizationId: z.union([z.uuid(), z.literal('')]),
  dueDate: z.iso.date(),
  description: z.string().trim().max(2000),
});
const createFields = limits.extend({
  debtorName: z.string().trim().min(1).max(200),
  invoiceNumber: z.string().trim().min(1).max(100),
  issueDate: z.iso.date(),
  currency: z.string().regex(/^[A-Z]{3}$/),
  faceValue: z
    .string()
    .regex(/^(0|[1-9][0-9]*)(\.[0-9]{1,4})?$/)
    .refine((value) => /[1-9]/.test(value)),
});

function text(form: FormData, name: string) {
  return form.get(name) ?? '';
}

function readFields(form: FormData) {
  return {
    debtorName: text(form, 'debtorName'),
    debtorOrganizationId: text(form, 'debtorOrganizationId'),
    dueDate: text(form, 'dueDate'),
    description: text(form, 'description'),
  };
}

async function invoiceSession(profileId: string) {
  const { access } = await readSession();
  if (!access) redirect('/sign-in?expired=1');
  const account = await getProfile(access);
  if (account.status === 401) redirect('/sign-in?expired=1');
  if (!account.profile)
    return { error: 'Could not confirm your account. Reload the page and try again.' };
  if (account.profile.id !== profileId) {
    return { error: 'The signed-in account changed. Reload the page and try again.' };
  }
  return { access };
}

function mutationError(operation: Operation, status: number): Feedback {
  if (status === 401) redirect('/sign-in?expired=1');
  if (status === 403) return { error: 'You do not have permission to make this invoice change.' };
  if (status === 404)
    return { error: operation === 'create' ? 'Organization unavailable.' : 'Invoice unavailable.' };
  if (status === 409) {
    if (operation === 'create')
      return { error: 'An invoice with this number already exists for this organization.' };
    if (operation === 'submit')
      return {
        error:
          'Submission requires a draft with an attached invoice document. Check the current invoice before trying again.',
      };
    return { error: 'Only draft invoices can be edited. Check the current invoice.' };
  }
  if (status === 400 || status === 422)
    return { error: 'Check the invoice details and try again.' };
  if (status === 429) return { error: 'Too many requests. Wait a moment and try again.' };
  return { error: 'We could not confirm the change. Check your invoices before trying again.' };
}

function openInvoice(invoiceId: string) {
  const path = `/invoices/${invoiceId}`;
  revalidatePath('/invoices');
  revalidatePath(path);
  redirect(path);
}

export async function createInvoice(
  organizationId: string,
  profileId: string,
  _previous: Feedback,
  form: FormData,
): Promise<Feedback> {
  if (!z.uuid().safeParse(organizationId).success) return { error: 'Organization unavailable.' };
  const parsed = createFields.safeParse({
    ...readFields(form),
    invoiceNumber: text(form, 'invoiceNumber'),
    issueDate: text(form, 'issueDate'),
    currency: text(form, 'currency'),
    faceValue: text(form, 'faceValue'),
  });
  if (!parsed.success || parsed.data.dueDate < parsed.data.issueDate) {
    return {
      error:
        'Check the invoice details. The amount must be positive and the due date must be on or after the issue date.',
    };
  }

  const session = await invoiceSession(profileId);
  if ('error' in session) return { error: session.error };
  const { debtorOrganizationId, description, ...fields } = parsed.data;
  const body: components['schemas']['CreateInvoiceRequest'] = {
    ...fields,
    organizationId,
    ...(debtorOrganizationId ? { debtorOrganizationId } : {}),
    ...(description ? { description } : {}),
  };
  const response = await identityClient()
    .POST('/invoices', {
      headers: bearer(session.access),
      body,
    })
    .catch(() => undefined);
  if (response?.response.status === 201 && response.data?.success)
    openInvoice(response.data.data.id);
  return mutationError('create', response?.response.status ?? 503);
}

export async function updateInvoice(
  invoiceId: string,
  profileId: string,
  initial: DraftFields,
  issueDate: string,
  _previous: Feedback,
  form: FormData,
): Promise<Feedback> {
  if (!z.uuid().safeParse(invoiceId).success) return { error: 'Invoice unavailable.' };
  const parsed = limits.safeParse(readFields(form));
  if (!parsed.success || parsed.data.dueDate < issueDate) {
    return { error: 'Check the invoice details. The due date must be on or after the issue date.' };
  }
  const fields = parsed.data;
  const patch: components['schemas']['UpdateInvoiceRequest'] = {
    ...(fields.debtorName !== initial.debtorName ? { debtorName: fields.debtorName } : {}),
    ...(fields.debtorOrganizationId !== initial.debtorOrganizationId
      ? { debtorOrganizationId: fields.debtorOrganizationId || null }
      : {}),
    ...(fields.dueDate !== initial.dueDate ? { dueDate: fields.dueDate } : {}),
    ...(fields.description !== initial.description ? { description: fields.description } : {}),
  };
  if (!Object.keys(patch).length) return { error: 'Change at least one field before saving.' };

  const session = await invoiceSession(profileId);
  if ('error' in session) return { error: session.error };
  const response = await identityClient()
    .PATCH('/invoices/{invoiceId}', {
      headers: bearer(session.access),
      params: { path: { invoiceId } },
      body: patch,
    })
    .catch(() => undefined);
  if (response?.response.status === 200 && response.data?.success) openInvoice(invoiceId);
  return mutationError('update', response?.response.status ?? 503);
}

export async function submitInvoice(
  invoiceId: string,
  profileId: string,
  _previous: Feedback,
  form: FormData,
): Promise<Feedback> {
  if (!z.uuid().safeParse(invoiceId).success) return { error: 'Invoice unavailable.' };
  if (form.get('confirmSubmission') !== 'yes')
    return { error: 'Confirm that you want to submit the invoice.' };
  const session = await invoiceSession(profileId);
  if ('error' in session) return { error: session.error };

  const response = await identityClient()
    .POST('/invoices/{invoiceId}/submit', {
      headers: bearer(session.access),
      params: { path: { invoiceId } },
    })
    .catch(() => undefined);
  if (response?.response.status === 202 && response.data?.success) openInvoice(invoiceId);
  return mutationError('submit', response?.response.status ?? 503);
}

export async function attachInvoiceDocument(
  invoiceId: string,
  profileId: string,
  _previous: Feedback,
  form: FormData,
): Promise<Feedback> {
  if (!z.uuid().safeParse(invoiceId).success) return { error: 'Invoice unavailable.' };
  const input = z
    .object({
      documentId: z.string().trim().pipe(z.uuid()),
      documentType: z.enum(invoiceAttachmentTypes),
    })
    .safeParse({ documentId: form.get('documentId'), documentType: form.get('documentType') });

  if (!input.success) return { error: 'Enter a valid document ID and select a document type.' };
  const session = await invoiceSession(profileId);
  if ('error' in session) return { error: session.error };

  let result;
  try {
    result = await identityClient().POST('/invoices/{invoiceId}/documents', {
      headers: bearer(session.access),
      params: { path: { invoiceId } },
      body: input.data,
    });
  } catch {
    return {
      error: 'Attachment could not be confirmed. Check the document list before trying again.',
    };
  }

  const status = result.response.status;
  if (status === 201 && result.data?.success) openInvoice(invoiceId);
  if (status === 404) return { error: 'Invoice or document unavailable.' };
  if (status === 409)
    return { error: 'The invoice is no longer a draft or this document is already attached.' };
  if (status === 422)
    return { error: 'This document is not available to attach. Check its status and ownership.' };
  return mutationError('update', status);
}
