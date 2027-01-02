import type { components } from '@v-inveztor/contracts';
import { z } from 'zod';

type CreateRequest = components['schemas']['CreatePurchaseOrderRequest'];
type UpdateRequest = components['schemas']['UpdatePurchaseOrderRequest'];
type Order = components['schemas']['PurchaseOrder'];

export type DraftFields = {
  purchaseOrderNumber: string;
  supplierName: string;
  buyerName: string;
  issueDate: string;
  expectedDeliveryDate: string;
  orderValue: string;
  currency: string;
  description: string;
};
export const emptyDraft: DraftFields = {
  purchaseOrderNumber: '',
  supplierName: '',
  buyerName: '',
  issueDate: '',
  expectedDeliveryDate: '',
  orderValue: '',
  currency: '',
  description: '',
};

export function draftFields(order: Order): DraftFields {
  return {
    purchaseOrderNumber: order.purchaseOrderNumber,
    supplierName: order.supplierName,
    buyerName: order.buyerName,
    issueDate: order.issueDate,
    expectedDeliveryDate: order.expectedDeliveryDate ?? '',
    orderValue: order.orderValue,
    currency: order.currency,
    description: order.description ?? '',
  };
}

const nonblank = z.string().refine((value) => value.trim().length > 0);
const date = z.iso.date().refine((value) => !value.startsWith('0000-'));
const editable = z.object({
  supplierName: nonblank,
  buyerName: nonblank,
  expectedDeliveryDate: z.union([date, z.literal('')]),
  description: z.string(),
});
const creation = editable.extend({
  purchaseOrderNumber: nonblank,
  issueDate: date,
  orderValue: z
    .string()
    .regex(/^(0|[1-9][0-9]*)(\.[0-9]{1,4})?$/)
    .refine((value) => /[1-9]/.test(value)),
  currency: z.string().regex(/^[A-Z]{3}$/),
});

function editableFields(form: FormData) {
  return {
    supplierName: form.get('supplierName'),
    buyerName: form.get('buyerName'),
    expectedDeliveryDate: form.get('expectedDeliveryDate') ?? '',
    description: form.get('description') ?? '',
  };
}

export function createRequest(organizationId: string, form: FormData): CreateRequest | undefined {
  const parsed = creation.safeParse({
    ...editableFields(form),
    purchaseOrderNumber: form.get('purchaseOrderNumber'),
    issueDate: form.get('issueDate'),
    orderValue: form.get('orderValue'),
    currency: form.get('currency'),
  });
  if (!parsed.success) return;
  const { expectedDeliveryDate, description, ...required } = parsed.data;
  if (expectedDeliveryDate && expectedDeliveryDate < required.issueDate) return;
  return {
    organizationId,
    ...required,
    ...(expectedDeliveryDate && { expectedDeliveryDate }),
    ...(description && { description }),
  };
}

export function updateRequest(initial: DraftFields, form: FormData): UpdateRequest | string {
  const parsed = editable.safeParse(editableFields(form));
  if (!parsed.success) return 'Check the supplier, buyer, and expected delivery date.';
  const { supplierName, buyerName, expectedDeliveryDate, description } = parsed.data;
  if (!expectedDeliveryDate && initial.expectedDeliveryDate)
    return 'The expected delivery date cannot be cleared. Enter a replacement date.';
  if (expectedDeliveryDate && expectedDeliveryDate < initial.issueDate)
    return 'Expected delivery must be on or after the issue date.';
  const patch: UpdateRequest = {
    ...(supplierName !== initial.supplierName && { supplierName }),
    ...(buyerName !== initial.buyerName && { buyerName }),
    ...(expectedDeliveryDate &&
      expectedDeliveryDate !== initial.expectedDeliveryDate && { expectedDeliveryDate }),
    ...(description !== initial.description && { description }),
  };
  return Object.keys(patch).length ? patch : 'Change at least one field before saving.';
}
