/**
 * Demo data for vendor sections that have no API wiring yet. Shapes loosely
 * follow the contract (Transactions, Ledger, Invoice Bids, Notifications,
 * Verification) so the swap to real calls stays mechanical.
 */

export interface DemoBid {
  id: string;
  invoiceNumber: string;
  principalName: string;
  financierLabel: string;
  discountRatePercent: number;
  advanceRatePercent: number;
  amountOffered: number;
  netPayout: number;
  submittedAt: string;
  status: 'leading' | 'active' | 'outbid' | 'accepted' | 'withdrawn';
}

export const DEMO_BIDS: DemoBid[] = [
  {
    id: 'bid-1',
    invoiceNumber: 'INV-0041',
    principalName: 'Delta Logistics',
    financierLabel: 'Financier A-204',
    discountRatePercent: 2.1,
    advanceRatePercent: 85,
    amountOffered: 1_530_000,
    netPayout: 1_490_000,
    submittedAt: '2026-12-22T09:14:00Z',
    status: 'leading',
  },
  {
    id: 'bid-2',
    invoiceNumber: 'INV-0041',
    principalName: 'Delta Logistics',
    financierLabel: 'Financier C-118',
    discountRatePercent: 2.4,
    advanceRatePercent: 80,
    amountOffered: 1_440_000,
    netPayout: 1_398_000,
    submittedAt: '2026-12-22T08:40:00Z',
    status: 'active',
  },
  {
    id: 'bid-3',
    invoiceNumber: 'INV-0041',
    principalName: 'Delta Logistics',
    financierLabel: 'Financier B-077',
    discountRatePercent: 2.9,
    advanceRatePercent: 80,
    amountOffered: 1_440_000,
    netPayout: 1_390_000,
    submittedAt: '2026-12-21T16:05:00Z',
    status: 'outbid',
  },
  {
    id: 'bid-4',
    invoiceNumber: 'INV-0038',
    principalName: 'ABC Distribution',
    financierLabel: 'Financier D-311',
    discountRatePercent: 1.9,
    advanceRatePercent: 85,
    amountOffered: 2_720_000,
    netPayout: 2_660_000,
    submittedAt: '2026-12-20T11:30:00Z',
    status: 'leading',
  },
  {
    id: 'bid-5',
    invoiceNumber: 'INV-0038',
    principalName: 'ABC Distribution',
    financierLabel: 'Financier A-204',
    discountRatePercent: 2.2,
    advanceRatePercent: 85,
    amountOffered: 2_720_000,
    netPayout: 2_652_000,
    submittedAt: '2026-12-20T10:02:00Z',
    status: 'active',
  },
  {
    id: 'bid-6',
    invoiceNumber: 'INV-0036',
    principalName: 'Greenfield Agro',
    financierLabel: 'Financier A-204',
    discountRatePercent: 2.5,
    advanceRatePercent: 80,
    amountOffered: 1_680_000,
    netPayout: 1_629_600,
    submittedAt: '2026-08-12T10:00:00Z',
    status: 'accepted',
  },
];

export interface DemoFacility {
  id: string;
  invoiceNumber: string;
  principalName: string;
  financierLabel: string;
  financedAmount: number;
  repaidAmount: number;
  disbursedAt: string;
  maturityDate: string;
  status: 'active' | 'due_soon' | 'overdue' | 'repaid';
}

export const DEMO_FACILITIES: DemoFacility[] = [
  {
    id: 'fac-1',
    invoiceNumber: 'INV-0036',
    principalName: 'Greenfield Agro',
    financierLabel: 'Financier A-204',
    financedAmount: 1_680_000,
    repaidAmount: 0,
    disbursedAt: '2026-08-12',
    maturityDate: '2027-01-08',
    status: 'due_soon',
  },
  {
    id: 'fac-2',
    invoiceNumber: 'INV-0033',
    principalName: 'Delta Logistics',
    financierLabel: 'Financier C-118',
    financedAmount: 784_000,
    repaidAmount: 0,
    disbursedAt: '2026-08-17',
    maturityDate: '2027-01-13',
    status: 'active',
  },
  {
    id: 'fac-3',
    invoiceNumber: 'INV-0031',
    principalName: 'Delta Logistics',
    financierLabel: 'Financier B-077',
    financedAmount: 2_200_000,
    repaidAmount: 2_200_000,
    disbursedAt: '2026-07-29',
    maturityDate: '2026-09-25',
    status: 'repaid',
  },
  {
    id: 'fac-4',
    invoiceNumber: 'INV-0027',
    principalName: 'ABC Distribution',
    financierLabel: 'Financier D-311',
    financedAmount: 3_040_000,
    repaidAmount: 1_200_000,
    disbursedAt: '2026-09-02',
    maturityDate: '2026-12-16',
    status: 'overdue',
  },
  {
    id: 'fac-5',
    invoiceNumber: 'INV-0024',
    principalName: 'Lagos Freight Co.',
    financierLabel: 'Financier A-204',
    financedAmount: 1_120_000,
    repaidAmount: 1_120_000,
    disbursedAt: '2026-06-20',
    maturityDate: '2026-08-19',
    status: 'repaid',
  },
];

export interface DemoAccount {
  id: string;
  name: string;
  kind: 'wallet' | 'escrow' | 'settlement';
  currency: 'NGN';
  available: number;
  ledger: number;
  accountNumber: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: 'acc-wallet',
    name: 'IDF Wallet',
    kind: 'wallet',
    currency: 'NGN',
    available: 4_862_500,
    ledger: 5_012_500,
    accountNumber: '9012 •••• 4471',
  },
  {
    id: 'acc-escrow',
    name: 'Collections escrow',
    kind: 'escrow',
    currency: 'NGN',
    available: 0,
    ledger: 1_840_000,
    accountNumber: '9012 •••• 4488',
  },
  {
    id: 'acc-settle',
    name: 'Settlement account',
    kind: 'settlement',
    currency: 'NGN',
    available: 612_300,
    ledger: 612_300,
    accountNumber: '9012 •••• 4495',
  },
];

export interface DemoTransaction {
  id: string;
  reference: string;
  description: string;
  type: 'disbursement' | 'repayment' | 'fee' | 'withdrawal' | 'late_fee' | 'refund';
  direction: 'credit' | 'debit';
  amount: number;
  status: 'completed' | 'pending' | 'failed';
  occurredAt: string;
  accountName: string;
}

export const DEMO_TRANSACTIONS: DemoTransaction[] = [
  {
    id: 'txn-01',
    reference: 'TXN-90231',
    description: 'Withdrawal to Access Bank ••6789',
    type: 'withdrawal',
    direction: 'debit',
    amount: 1_500_000,
    status: 'pending',
    occurredAt: '2026-12-22T14:10:00Z',
    accountName: 'IDF Wallet',
  },
  {
    id: 'txn-02',
    reference: 'TXN-90217',
    description: 'Late fee · INV-0027',
    type: 'late_fee',
    direction: 'debit',
    amount: 42_000,
    status: 'completed',
    occurredAt: '2026-12-21T07:00:00Z',
    accountName: 'IDF Wallet',
  },
  {
    id: 'txn-03',
    reference: 'TXN-90188',
    description: 'Withdrawal to Access Bank ••6789',
    type: 'withdrawal',
    direction: 'debit',
    amount: 800_000,
    status: 'failed',
    occurredAt: '2026-12-19T10:45:00Z',
    accountName: 'IDF Wallet',
  },
  {
    id: 'txn-04',
    reference: 'TXN-90102',
    description: 'Partial repayment · INV-0027',
    type: 'repayment',
    direction: 'debit',
    amount: 1_200_000,
    status: 'completed',
    occurredAt: '2026-12-10T12:00:00Z',
    accountName: 'Collections escrow',
  },
  {
    id: 'txn-05',
    reference: 'TXN-89977',
    description: 'Disbursement · INV-0027 (Financier D-311)',
    type: 'disbursement',
    direction: 'credit',
    amount: 2_964_000,
    status: 'completed',
    occurredAt: '2026-09-02T09:30:00Z',
    accountName: 'IDF Wallet',
  },
  {
    id: 'txn-06',
    reference: 'TXN-89960',
    description: 'Platform fee · INV-0027',
    type: 'fee',
    direction: 'debit',
    amount: 15_200,
    status: 'completed',
    occurredAt: '2026-09-02T09:30:00Z',
    accountName: 'IDF Wallet',
  },
  {
    id: 'txn-07',
    reference: 'TXN-89841',
    description: 'Disbursement · INV-0033 (Financier C-118)',
    type: 'disbursement',
    direction: 'credit',
    amount: 760_480,
    status: 'completed',
    occurredAt: '2026-08-17T11:20:00Z',
    accountName: 'IDF Wallet',
  },
  {
    id: 'txn-08',
    reference: 'TXN-89802',
    description: 'Disbursement · INV-0036 (Financier A-204)',
    type: 'disbursement',
    direction: 'credit',
    amount: 1_629_600,
    status: 'completed',
    occurredAt: '2026-08-12T10:05:00Z',
    accountName: 'IDF Wallet',
  },
  {
    id: 'txn-09',
    reference: 'TXN-89650',
    description: 'Repayment received · INV-0031',
    type: 'repayment',
    direction: 'credit',
    amount: 2_200_000,
    status: 'completed',
    occurredAt: '2026-09-25T15:40:00Z',
    accountName: 'Settlement account',
  },
  {
    id: 'txn-10',
    reference: 'TXN-89514',
    description: 'Disbursement · INV-0031 (Financier B-077)',
    type: 'disbursement',
    direction: 'credit',
    amount: 2_134_000,
    status: 'completed',
    occurredAt: '2026-07-29T08:15:00Z',
    accountName: 'IDF Wallet',
  },
  {
    id: 'txn-11',
    reference: 'TXN-89420',
    description: 'Fee refund · INV-0029 withdrawn',
    type: 'refund',
    direction: 'credit',
    amount: 6_500,
    status: 'completed',
    occurredAt: '2026-07-12T13:00:00Z',
    accountName: 'IDF Wallet',
  },
  {
    id: 'txn-12',
    reference: 'TXN-89301',
    description: 'Repayment received · INV-0024',
    type: 'repayment',
    direction: 'credit',
    amount: 1_120_000,
    status: 'completed',
    occurredAt: '2026-08-19T09:00:00Z',
    accountName: 'Settlement account',
  },
];

export interface DemoDocument {
  id: string;
  name: string;
  category: 'KYB' | 'Invoice' | 'Agreement' | 'Statement';
  sizeKb: number;
  uploadedAt: string;
  status: 'verified' | 'in_review' | 'expiring' | 'rejected';
}

export const DEMO_DOCUMENTS: DemoDocument[] = [
  {
    id: 'doc-1',
    name: 'CAC Certificate of Incorporation.pdf',
    category: 'KYB',
    sizeKb: 842,
    uploadedAt: '2026-09-18',
    status: 'verified',
  },
  {
    id: 'doc-2',
    name: 'Memorandum & Articles of Association.pdf',
    category: 'KYB',
    sizeKb: 2310,
    uploadedAt: '2026-09-18',
    status: 'verified',
  },
  {
    id: 'doc-3',
    name: 'CAC Status Report.pdf',
    category: 'KYB',
    sizeKb: 396,
    uploadedAt: '2026-09-18',
    status: 'verified',
  },
  {
    id: 'doc-4',
    name: 'Utility bill - Nov 2026.pdf',
    category: 'KYB',
    sizeKb: 518,
    uploadedAt: '2026-12-02',
    status: 'in_review',
  },
  {
    id: 'doc-5',
    name: 'Tax Clearance Certificate 2025.pdf',
    category: 'KYB',
    sizeKb: 274,
    uploadedAt: '2026-01-14',
    status: 'expiring',
  },
  {
    id: 'doc-6',
    name: 'INV-0043 - ABC Distribution.pdf',
    category: 'Invoice',
    sizeKb: 188,
    uploadedAt: '2026-10-05',
    status: 'verified',
  },
  {
    id: 'doc-7',
    name: 'INV-0044 - Lagos Freight Co.pdf',
    category: 'Invoice',
    sizeKb: 204,
    uploadedAt: '2026-10-08',
    status: 'in_review',
  },
  {
    id: 'doc-8',
    name: 'INV-0039 - Nkiru Retail HQ.pdf',
    category: 'Invoice',
    sizeKb: 176,
    uploadedAt: '2026-09-28',
    status: 'rejected',
  },
  {
    id: 'doc-9',
    name: 'IDF Master Receivables Agreement.pdf',
    category: 'Agreement',
    sizeKb: 1290,
    uploadedAt: '2026-10-02',
    status: 'verified',
  },
  {
    id: 'doc-10',
    name: 'Account statement - Nov 2026.pdf',
    category: 'Statement',
    sizeKb: 312,
    uploadedAt: '2026-12-01',
    status: 'verified',
  },
];

export interface DemoNotification {
  id: string;
  title: string;
  body: string;
  category: 'invoice' | 'bidding' | 'payment' | 'compliance' | 'system';
  createdAt: string;
  read: boolean;
}

export const DEMO_NOTIFICATIONS: DemoNotification[] = [
  {
    id: 'ntf-1',
    title: 'New leading bid on INV-0041',
    body: 'Financier A-204 offered 2.1% discount at 85% advance. Auction closes in 4h 12m.',
    category: 'bidding',
    createdAt: '2026-12-22T09:14:00Z',
    read: false,
  },
  {
    id: 'ntf-2',
    title: 'INV-0027 is overdue',
    body: 'ABC Distribution has not settled. A late fee of ₦42,000 has been applied.',
    category: 'payment',
    createdAt: '2026-12-21T07:00:00Z',
    read: false,
  },
  {
    id: 'ntf-3',
    title: 'Withdrawal failed',
    body: 'Your withdrawal of ₦800,000 could not be completed. Retry from Transactions.',
    category: 'payment',
    createdAt: '2026-12-19T10:45:00Z',
    read: false,
  },
  {
    id: 'ntf-4',
    title: 'Utility bill received',
    body: 'Compliance is reviewing the utility bill you uploaded on 2 Dec.',
    category: 'compliance',
    createdAt: '2026-12-02T12:30:00Z',
    read: true,
  },
  {
    id: 'ntf-5',
    title: 'INV-0044 awaiting principal',
    body: 'Lagos Freight Co. has not confirmed yet. We sent a third reminder.',
    category: 'invoice',
    createdAt: '2026-10-12T08:00:00Z',
    read: true,
  },
  {
    id: 'ntf-6',
    title: 'INV-0043 approved by principal',
    body: 'Ibrahim Danjuma at ABC Distribution confirmed this invoice.',
    category: 'invoice',
    createdAt: '2026-10-07T10:30:00Z',
    read: true,
  },
  {
    id: 'ntf-7',
    title: 'Scheduled maintenance',
    body: 'Payouts will pause on 28 Dec, 01:00-03:00 WAT.',
    category: 'system',
    createdAt: '2026-12-18T16:00:00Z',
    read: true,
  },
];

export interface DemoTicket {
  id: string;
  subject: string;
  status: 'open' | 'awaiting_you' | 'resolved';
  updatedAt: string;
}

export const DEMO_TICKETS: DemoTicket[] = [
  {
    id: 'SUP-1042',
    subject: 'Withdrawal TXN-90188 failed',
    status: 'open',
    updatedAt: '2026-12-19T11:02:00Z',
  },
  {
    id: 'SUP-1017',
    subject: 'Update operational bank account',
    status: 'awaiting_you',
    updatedAt: '2026-12-05T09:40:00Z',
  },
  {
    id: 'SUP-0988',
    subject: 'Principal invite not received by Greenfield Brewers',
    status: 'resolved',
    updatedAt: '2026-11-21T14:15:00Z',
  },
];

export const DEMO_FAQS = [
  {
    q: 'How long does principal confirmation take?',
    a: 'Most principals confirm within 2 working days. We send automatic reminders on day 2 and day 4.',
  },
  {
    q: 'When do I receive funds after accepting a bid?',
    a: 'Disbursement to your IDF wallet usually lands within 2 hours of acceptance on working days.',
  },
  {
    q: 'What happens if my principal pays late?',
    a: 'After a 3 working-day grace period, a default fee applies and daily charges accrue until settlement.',
  },
  {
    q: 'Can I withdraw an invoice from auction?',
    a: 'Yes, until you accept a bid. Withdrawn invoices can be resubmitted after 24 hours.',
  },
];
