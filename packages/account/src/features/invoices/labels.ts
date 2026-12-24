import type { components } from '@v-inveztor/contracts';

export const invoiceStatusLabels = {
  draft: 'Draft',
  submitted: 'Submitted',
  under_review: 'Under review',
  verified: 'Verified',
  rejected: 'Rejected',
  listed: 'Listed',
  partially_funded: 'Partially funded',
  funded: 'Funded',
  settled: 'Settled',
  defaulted: 'Defaulted',
  cancelled: 'Cancelled',
} satisfies Record<components['schemas']['Invoice']['status'], string>;
