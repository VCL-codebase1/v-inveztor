import type { components } from '@v-inveztor/contracts';

export type Invoice = components['schemas']['Invoice'];
export type DraftFields = {
  debtorName: string;
  debtorOrganizationId: string;
  dueDate: string;
  description: string;
};
export type CreateFields = DraftFields & {
  invoiceNumber: string;
  issueDate: string;
  currency: string;
  faceValue: string;
};

export const emptyInvoice: CreateFields = {
  invoiceNumber: '',
  debtorName: '',
  debtorOrganizationId: '',
  issueDate: '',
  dueDate: '',
  currency: '',
  faceValue: '',
  description: '',
};

export function draftFields(invoice: Invoice): DraftFields {
  return {
    debtorName: invoice.debtorName,
    debtorOrganizationId: invoice.debtorOrganizationId ?? '',
    dueDate: invoice.dueDate,
    description: invoice.description ?? '',
  };
}
