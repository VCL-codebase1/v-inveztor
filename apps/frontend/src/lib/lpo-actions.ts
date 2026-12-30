'use server';
import { getPurchaseOrder } from './lpo-orders';

import { z } from 'zod';
import { redirect } from 'next/navigation';
import { identityClient, bearer } from '@v-inveztor/account/lib/identity';
import { readSession } from '@v-inveztor/account/lib/session';
import { requireDesignPreview } from './design-preview';

const text = z.string().trim().min(1);
const editable = z.object({
  buyerName: text,
  supplierName: text,
  expectedDeliveryDate: z.iso.date().optional(),
  description: text.optional(),
});
const draft = editable.extend({
  organizationId: z.uuid(),
  purchaseOrderNumber: text,
  issueDate: z.iso.date(),
  currency: z.enum(['NGN', 'USD']),
  orderValue: z.string().regex(/^(0|[1-9][0-9]*)(\.[0-9]{1,4})?$/),
});
const attachment = z.object({
  documentId: z.uuid(),
  documentType: z.enum(['purchase_order', 'contract', 'delivery_note', 'other']),
});
export async function saveOrder(_: string, form: FormData) {
  requireDesignPreview();
  const { access } = await readSession();
  if (!access) redirect('/sign-in?expired=1');
  const client = identityClient(),
    headers = bearer(access);
  const fields = Object.fromEntries([...form.entries()].filter(([, v]) => v !== ''));
  const invalid = 'Check the required fields, dates and amounts.';
  let id = '',
    status = 0,
    success = false;
  try {
    if (fields.action === 'create') {
      const input = draft.safeParse(fields);
      if (!input.success) return invalid;
      const r = await client.POST('/purchase-orders', { headers, body: input.data });
      status = r.response.status;
      if (r.data?.success) {
        id = r.data.data.id;
        success = true;
      }
    } else {
      const key = z.uuid().safeParse(fields.id);
      if (!key.success) return invalid;
      id = key.data;
      const params = { path: { purchaseOrderId: id } };
      if (fields.action === 'finance') {
        const input = z
          .object({
            purpose: text.max(2000),
            tenorDays: z.coerce.number().int().min(1).max(3650),
            requestedAmount: draft.shape.orderValue,
          })
          .safeParse(fields);
        if (!input.success) return invalid;
        const source = await getPurchaseOrder(access, id);
        if (!source.order || source.order.status !== 'submitted')
          return 'A submitted purchase order is required.';
        const r = await client.POST('/financing-applications', {
          headers,
          body: {
            ...input.data,
            sourceResourceId: id,
            organizationId: source.order.organizationId,
            currency: source.order.currency,
            productType: 'purchase_order_financing',
          },
        });
        status = r.response.status;
        success = !!r.data?.success;
      } else if (fields.action === 'submitFinance') {
        const path = { applicationId: id };
        const existing = await client.GET('/financing-applications/{applicationId}', {
          headers,
          params: { path },
        });
        if (
          !existing.data?.success ||
          existing.data.data.productType !== 'purchase_order_financing' ||
          existing.data.data.status !== 'draft'
        )
          return 'A purchase order financing draft is required.';
        const r = await client.POST('/financing-applications/{applicationId}/submit', {
          headers,
          params: { path },
        });
        status = r.response.status;
        success = !!r.data?.success;
      } else if (fields.action === 'update') {
        const input = editable.safeParse(fields);
        if (!input.success) return invalid;
        const r = await client.PATCH('/purchase-orders/{purchaseOrderId}', {
          headers,
          params,
          body: input.data,
        });
        status = r.response.status;
        success = !!r.data?.success;
      } else if (fields.action === 'attach') {
        const input = attachment.safeParse(fields);
        if (!input.success) return invalid;
        const r = await client.POST('/purchase-orders/{purchaseOrderId}/documents', {
          headers,
          params,
          body: input.data,
        });
        status = r.response.status;
        success = !!r.data?.success;
      } else if (fields.action === 'submit') {
        const r = await client.POST('/purchase-orders/{purchaseOrderId}/submit', {
          headers,
          params,
        });
        status = r.response.status;
        success = !!r.data?.success;
      } else return invalid;
    }
  } catch {
    return 'Could not confirm the change. Reload before trying again.';
  }
  if (status === 401) redirect('/sign-in?expired=1');
  if (!success)
    return status === 403
      ? 'You do not have permission to perform this action.'
      : status === 409
        ? 'Order conflict. Reload the order before continuing.'
        : status === 429
          ? 'Too many requests. Try again later.'
          : status === 422 || status === 400
            ? invalid
            : 'Could not confirm the change. Reload before trying again.';
  if (fields.action === 'finance' || fields.action === 'submitFinance')
    redirect('/lpo/financing/api');
  if (fields.action === 'attach') return 'Document attached.';
  redirect('/lpo/purchase-orders/api?id=' + encodeURIComponent(id));
}
