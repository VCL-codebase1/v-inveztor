import type { components } from '@v-inveztor/contracts';

type FinancingProduct = components['schemas']['FinancingProduct'];

export const financingProducts = [
  { code: 'invoice_discounting', name: 'Invoice Discounting' },
  { code: 'purchase_order_financing', name: 'Purchase Order Financing' },
] satisfies Pick<FinancingProduct, 'code' | 'name'>[];
