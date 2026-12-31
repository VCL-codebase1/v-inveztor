import type { components } from '@v-inveztor/contracts';
type Order = components['schemas']['PurchaseOrder'];
export const labels: Record<Order['status'], string> = {
  draft: 'Draft',
  submitted: 'Submitted',
  under_review: 'Under review',
  approved: 'Approved',
  rejected: 'Rejected',
  funding: 'Funding open',
  funded: 'Funded',
  completed: 'Completed',
  cancelled: 'Cancelled',
};
export function money(value: string, currency = 'NGN') {
  const [whole = '0', fraction] = value.split('.');
  return (
    (currency === 'NGN' ? '₦' : currency + ' ') +
    BigInt(whole).toLocaleString('en-US') +
    (fraction ? '.' + fraction : '')
  );
}
export function toRow(order: Order) {
  return {
    id: order.id,
    issue: order.issueDate?.split('-').reverse().join('/'),
    number: order.purchaseOrderNumber,
    buyer: order.buyerName,
    supplier: order.supplierName,
    amount: money(order.orderValue, order.currency),
    due: order.expectedDeliveryDate?.split('-').reverse().join('/') ?? '—',
    status: labels[order.status],
  };
}
export type OrderRow = Omit<ReturnType<typeof toRow>, 'issue'> & { issue?: string };
export const buyers = [
  'ABC Distribution',
  'Lagos Freight Co.',
  'Delta Logistics',
  'Nkiru Retail HQ',
];
const suppliers = [
  'Zenith Packaging Ltd',
  'Kano Steel Works',
  'Prime Cartons Ltd',
  'Eko Fabrication Ltd',
];
export const filters = [
  'All',
  'Draft',
  'Under review',
  'Approved',
  'Funding open',
  'Awarded · funding due',
  'Funded',
  'Execution in progress',
  'Delivery and acceptance',
  'Overdue',
  'Completed',
  'Rejected',
];
const sample: [number, number, number, string, string, number][] = [
  [43, 0, 0, '2450000', '12/10', 3],
  [44, 1, 1, '960000', '18/10', 2],
  [41, 2, 2, '1800000', '09/10', 4],
  [38, 0, 3, '3200000', '20/10', 5],
  [39, 3, 0, '610000', '02/10', 11],
  [36, 2, 1, '2100000', '08/10', 7],
  [33, 1, 2, '980000', '13/10', 8],
  [29, 0, 3, '1500000', '01/09', 10],
  [31, 2, 0, '1200000', '25/09', 9],
  [45, 0, 1, '50000000', '30/11', 3],
];
export const orders: OrderRow[] = sample.map(([id, b, s, value, date, status]) => ({
  id: String(id),
  number: 'PO-00' + id,
  buyer: buyers[b]!,
  supplier: suppliers[s]!,
  amount: money(value),
  due: date + '/2026',
  status: filters[status]!,
}));
