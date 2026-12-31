import type { components } from '@v-inveztor/contracts';

export const invoiceAttachmentTypes = [
  'invoice',
  'purchase_order',
  'delivery_note',
  'contract',
  'other',
] as const;

export const attachmentTypes = {
  invoice: 'Invoice',
  purchase_order: 'Purchase order',
  delivery_note: 'Delivery note',
  contract: 'Contract',
  other: 'Other',
} satisfies Record<components['schemas']['AttachDocumentRequest']['documentType'], string>;
