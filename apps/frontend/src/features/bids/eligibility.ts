import type { components } from '@v-inveztor/contracts';

export function invoiceAcceptsBids(status: components['schemas']['Invoice']['status']) {
  return status === 'listed' || status === 'partially_funded';
}
