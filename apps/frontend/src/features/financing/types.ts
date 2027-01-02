import type { components } from '@v-inveztor/contracts';

type Request = components['schemas']['CreateFinancingApplicationRequest'];

export type FinancingIntakeSource = Pick<Request, 'organizationId' | 'currency'> & {
  id: string;
  productType: Extract<Request['productType'], 'invoice_discounting' | 'purchase_order_financing'>;
};

export type FinancingFeedback = { error?: string; applicationId?: string };
