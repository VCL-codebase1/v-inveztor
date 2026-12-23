import type { components } from '@v-inveztor/contracts';

export const creditAssessmentPurposeLabels = {
  invoice_financing: 'Invoice financing',
  purchase_order_financing: 'Purchase order financing',
  rent_financing: 'Rent financing',
  salary_financing: 'Salary financing',
} satisfies Record<components['schemas']['CreditAssessmentRequest']['purpose'], string>;

export const creditAssessmentStatusLabels = {
  queued: 'Queued',
  in_progress: 'In progress',
  completed: 'Completed',
  failed: 'Failed',
} satisfies Record<components['schemas']['CreditAssessment']['status'], string>;
