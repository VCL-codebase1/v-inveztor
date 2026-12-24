import type {
  PrincipalAgreementItem,
  PrincipalCompanyProfile,
  PrincipalDocumentItem,
  PrincipalHistoryItem,
  PrincipalLinkedVendor,
  PrincipalNotificationItem,
  PrincipalObligation,
  PrincipalPendingInvoice,
  PrincipalSessionItem,
  PrincipalSettingsState,
  PrincipalSupportTicket,
  PrincipalTeamMember,
  PrincipalVendorLinkRequest,
} from './types';

export const DEFAULT_PRINCIPAL_PROFILE: PrincipalCompanyProfile = {
  legalName: 'Delta Logistics Plc',
  industry: 'Logistics',
  cacNumber: 'RC ••••812',
  registeredAddress: '7 Creek Rd, Apapa, Lagos',
  confirmationEmail: 'confirmations@deltalogistics.com',
  authorisedSignatory: 'Ngozi Eze · NIN verified',
  verificationDate: 'Approved 05 Jun 2026',
  howJoined: 'Self-onboarded',
  howJoinedNote: 'Not an active bidder or borrower',
  designatedAccount: 'Partner bank · DEMO-ACCOUNT · V-1 TFP Collections · Delta Logistics',
};

export const SEED_TEAM: PrincipalTeamMember[] = [
  {
    id: 'tm-1',
    name: 'Funke Adebayo',
    initials: 'FA',
    tone: 'blue',
    role: 'Principal procurement officer',
    email: 'funke@deltalogistics.com',
    permission: 'Verify purchase orders',
  },
  {
    id: 'tm-2',
    name: 'Segun Ojo',
    initials: 'SO',
    tone: 'purple',
    role: 'Principal finance officer',
    email: 'segun@deltalogistics.com',
    permission: 'Verify invoices and payments',
  },
  {
    id: 'tm-3',
    name: 'Ngozi Eze',
    initials: 'NE',
    tone: 'green',
    role: 'Principal administrator',
    email: 'ngozi@deltalogistics.com',
    permission: 'Manage principal account',
  },
];

export const SEED_PENDING_INVOICES: PrincipalPendingInvoice[] = [
  {
    id: 'inv-0052',
    invoiceNumber: 'INV-0052',
    vendorName: 'Nkiru Retail Ltd',
    vendorInitials: 'NR',
    vendorTone: 'cyan',
    amount: 1500000,
    dueDate: '28/10/2026',
    waitingDays: 4,
    remindersSent: 2,
    status: 'to_confirm',
    poNumber: 'PO-DL-2026-0814',
    deliveryNoteRef: 'DN-NR-4410',
    submittedDate: '26/09/2026',
    description: 'Fleet packaging supplies & warehouse consumables (Apapa Hub Q3)',
  },
  {
    id: 'inv-0053',
    invoiceNumber: 'INV-0053',
    vendorName: 'Adaeze Textiles Ltd',
    vendorInitials: 'AT',
    vendorTone: 'green',
    amount: 3400000,
    dueDate: '29/11/2026',
    waitingDays: 2,
    remindersSent: 1,
    status: 'to_confirm',
    poNumber: 'PO-DL-2026-0829',
    deliveryNoteRef: 'DN-AT-1192',
    submittedDate: '28/09/2026',
    description: 'Branded driver uniforms & safety gear batch (1,200 units)',
  },
];

export const SEED_HISTORY: PrincipalHistoryItem[] = [
  {
    id: 'hist-0041',
    invoiceNumber: 'INV-0041',
    vendorName: 'Nkiru Retail Ltd',
    vendorInitials: 'NR',
    vendorTone: 'cyan',
    amount: 1800000,
    decidedDate: '12/09/2026',
    outcome: 'confirmed',
    detail: 'Due 09/10/2026',
  },
  {
    id: 'hist-0036',
    invoiceNumber: 'INV-0036',
    vendorName: 'Nkiru Retail Ltd',
    vendorInitials: 'NR',
    vendorTone: 'cyan',
    amount: 2100000,
    decidedDate: '05/09/2026',
    outcome: 'confirmed',
    detail: 'Due 08/10/2026',
  },
  {
    id: 'hist-0031',
    invoiceNumber: 'INV-0031',
    vendorName: 'Nkiru Retail Ltd',
    vendorInitials: 'NR',
    vendorTone: 'cyan',
    amount: 1200000,
    decidedDate: '27/08/2026',
    outcome: 'confirmed',
    detail: 'Due 25/09/2026',
  },
  {
    id: 'hist-0022',
    invoiceNumber: 'INV-0022',
    vendorName: 'Nkiru Retail Ltd',
    vendorInitials: 'NR',
    vendorTone: 'cyan',
    amount: 2200000,
    decidedDate: '20/07/2026',
    outcome: 'confirmed',
    detail: 'Due 14/08/2026',
  },
  {
    id: 'hist-0027',
    invoiceNumber: 'INV-0027',
    vendorName: 'Adaeze Textiles Ltd',
    vendorInitials: 'AT',
    vendorTone: 'green',
    amount: 1125000,
    decidedDate: '10/08/2026',
    outcome: 'rejected',
    detail: 'The amount differs from the purchase order · Not eligible for listing',
  },
];

export const SEED_LINK_REQUESTS: PrincipalVendorLinkRequest[] = [
  {
    id: 'req-at',
    vendorName: 'Adaeze Textiles Ltd',
    vendorInitials: 'AT',
    vendorTone: 'green',
    rcNumber: 'RC 718203',
    tradesCount: 3,
    paymentTermsDays: 60,
    requestedDate: '30/09/2026',
  },
];

export const SEED_LINKED_VENDORS: PrincipalLinkedVendor[] = [
  {
    id: 'ven-nr',
    vendorName: 'Nkiru Retail Ltd',
    vendorInitials: 'NR',
    vendorTone: 'cyan',
    rcNumber: 'RC 489210',
    tradesCount: 14,
    paymentTermsDays: 45,
    linkedSince: '08 Jun 2026',
    totalConfirmedAmount: 7300000,
  },
  {
    id: 'ven-zf',
    vendorName: 'Zainab Haulage & Supply Ltd',
    vendorInitials: 'ZH',
    vendorTone: 'amber',
    rcNumber: 'RC 602145',
    tradesCount: 5,
    paymentTermsDays: 60,
    linkedSince: '19 Jul 2026',
    totalConfirmedAmount: 4200000,
  },
];

export const SEED_OBLIGATIONS: PrincipalObligation[] = [
  {
    id: 'obl-0041',
    invoiceNumber: 'INV-0041',
    vendorName: 'Nkiru Retail Ltd',
    vendorInitials: 'NR',
    vendorTone: 'cyan',
    amount: 1800000,
    dueDate: '09/10/2026',
    daysLabel: '7 days',
    status: 'due_soon',
  },
  {
    id: 'obl-0036',
    invoiceNumber: 'INV-0036',
    vendorName: 'Nkiru Retail Ltd',
    vendorInitials: 'NR',
    vendorTone: 'cyan',
    amount: 2100000,
    dueDate: '08/10/2026',
    daysLabel: '6 days',
    status: 'due_soon',
  },
  {
    id: 'obl-0031',
    invoiceNumber: 'INV-0031',
    vendorName: 'Nkiru Retail Ltd',
    vendorInitials: 'NR',
    vendorTone: 'cyan',
    amount: 1200000,
    dueDate: '25/09/2026',
    daysLabel: '7 days overdue',
    status: 'overdue',
  },
  {
    id: 'obl-0022',
    invoiceNumber: 'INV-0022',
    vendorName: 'Nkiru Retail Ltd',
    vendorInitials: 'NR',
    vendorTone: 'cyan',
    amount: 2200000,
    dueDate: '14/08/2026',
    daysLabel: 'Paid on time',
    status: 'paid',
  },
];

export const SEED_DOCUMENTS: PrincipalDocumentItem[] = [
  {
    id: 'doc-1',
    title: 'CAC certificate, status report',
    subtitle: 'KYC · Uploaded 02 Jun 2026',
    status: 'available',
    fileName: 'delta-logistics-cac-status.pdf',
  },
  {
    id: 'doc-2',
    title: 'Audited financial statements',
    subtitle: 'KYC · Uploaded 02 Jun 2026',
    status: 'available',
    fileName: 'delta-logistics-audited-fs-2025.pdf',
  },
  {
    id: 'doc-3',
    title: 'Evidence of payment history',
    subtitle: 'KYC · Uploaded 02 Jun 2026',
    status: 'available',
    fileName: 'delta-logistics-payment-history.pdf',
  },
  {
    id: 'doc-4',
    title: 'Directors and shareholders',
    subtitle: 'KYC · Uploaded 02 Jun 2026',
    status: 'available',
    fileName: 'delta-logistics-directors-register.pdf',
  },
  {
    id: 'doc-5',
    title: 'Authorised signatory NIN',
    subtitle: 'KYC · Uploaded 02 Jun 2026',
    status: 'available',
    fileName: 'ngozi-eze-nin-verification.pdf',
  },
];

export const SEED_AGREEMENTS: PrincipalAgreementItem[] = [
  {
    id: 'agr-1',
    title: 'Principal Participation Agreement v1.0',
    subtitle: 'Accepted 05 Jun 2026',
    status: 'accepted',
    summary:
      'Governs principal confirmation of vendor invoices, settlement obligations into designated collection accounts, and platform compliance.',
  },
  {
    id: 'agr-2',
    title: 'Platform Terms of Service v2.1',
    subtitle: 'Accepted 05 Jun 2026',
    status: 'accepted',
    summary:
      'General terms governing access to V-Inveztor IDF workflows, electronic acknowledgements, and audit logging.',
  },
  {
    id: 'agr-3',
    title: 'Privacy Policy v1.4',
    subtitle: 'Accepted 05 Jun 2026',
    status: 'accepted',
    summary:
      'Explains how corporate KYC records, authorised signatory data, and transaction logs are processed and protected.',
  },
  {
    id: 'agr-4',
    title: 'Principal Participation Agreement (amended) v1.1',
    subtitle: 'Review and accept',
    status: 'action_required',
    summary:
      'Updated settlement grace-period disclosures (7 calendar days) and electronic confirmation timestamping rules effective Q4 2026.',
  },
];

export const SEED_NOTIFICATIONS: PrincipalNotificationItem[] = [
  {
    id: 'notif-1',
    title: 'Invoice INV-0052 needs your confirmation',
    subtitle: 'Nkiru Retail Ltd · ₦1,500,000 · reminder 2 sent · Invoices',
    category: 'Invoices',
    unread: true,
    href: '/principals/to-confirm',
  },
  {
    id: 'notif-2',
    title: 'Invoice INV-0053 needs your confirmation',
    subtitle: 'Adaeze Textiles Ltd · ₦3,400,000 · Invoices',
    category: 'Invoices',
    unread: true,
    href: '/principals/to-confirm',
  },
  {
    id: 'notif-3',
    title: 'Late payment: INV-0031 is 7 days overdue',
    subtitle:
      '7 calendar day financing grace period · any fees depend on the financing agreement · Payments',
    category: 'Payments',
    unread: true,
    href: '/principals/obligations',
  },
  {
    id: 'notif-4',
    title: 'Payment due soon: INV-0036',
    subtitle: '₦2,100,000 due 08/10/2026 · Payments',
    category: 'Payments',
    unread: true,
    href: '/principals/obligations',
  },
  {
    id: 'notif-5',
    title: 'Adaeze Textiles Ltd wants to link to you',
    subtitle: '3 trades with you · 60-day terms · Vendors',
    category: 'Vendors',
    unread: true,
    href: '/principals/vendors',
  },
  {
    id: 'notif-6',
    title: 'Payment reconciled: INV-0022',
    subtitle: '₦2,200,000 · thank you · Payments',
    category: 'Payments',
    unread: false,
  },
  {
    id: 'notif-7',
    title: 'You confirmed INV-0041',
    subtitle: '₦1,800,000 · due 09/10/2026 · Invoices',
    category: 'Invoices',
    unread: false,
  },
  {
    id: 'notif-8',
    title: 'Your account was approved',
    subtitle: 'Welcome to IDF · Account',
    category: 'Account',
    unread: false,
  },
];

export const SEED_TICKETS: PrincipalSupportTicket[] = [
  {
    id: 'tkt-3011',
    ticketNumber: 'TKT-3011',
    subject: 'Paying an invoice',
    status: 'resolved',
  },
];

export const SEED_SESSIONS: PrincipalSessionItem[] = [
  {
    id: 'ses-1',
    device: 'Chrome on Windows',
    location: 'Lagos, NG · this device · active now',
    isCurrent: true,
  },
  {
    id: 'ses-2',
    device: 'Safari on iPhone',
    location: 'Lagos, NG · 3 hours ago',
    isCurrent: false,
  },
];

export const SEED_SETTINGS: PrincipalSettingsState = {
  emailChannel: true,
  smsChannel: true,
  inAppChannel: true,
  newInvoicesNotice: true,
  paymentRemindersNotice: true,
  vendorLinkRequestsNotice: true,
  latePaymentNotices: true,
  twoFactorEnabled: true,
  loginAlertsEnabled: true,
};

export const KYC_CHECKLIST_ITEMS = [
  { title: 'Company details', subtitle: 'Delta Logistics Plc' },
  {
    title: 'Blue-chip eligibility',
    subtitle: 'Audited financials and evidence of your payment history',
  },
  {
    title: 'Registration documents',
    subtitle: 'CAC certificate, Memorandum and Articles, status report',
  },
  { title: 'Business location', subtitle: 'Operational address and utility bill' },
  { title: 'Directors & shareholders', subtitle: 'Who owns and controls the company' },
  {
    title: 'Authorised signatory & contacts',
    subtitle: 'Signatory ID, plus at least two confirmation contacts',
  },
  {
    title: 'Payment account',
    subtitle: 'The account you pay from, and the designated account you pay into',
  },
  { title: 'Principal Participation Agreement', subtitle: 'Review and accept' },
];

export const PRINCIPAL_FAQS = [
  {
    question: 'What am I confirming?',
    answer:
      'When you confirm an invoice, you acknowledge that the goods or services were delivered as stated on the purchase order and that your company owes 100% of the invoice amount on the due date.',
  },
  {
    question: 'What if some details do not match?',
    answer:
      'Do not confirm the invoice. You can ask the vendor for clarification or reject the invoice with a clear reason. Rejected invoices are blocked from financing review.',
  },
  {
    question: 'Where do I pay?',
    answer:
      'Always pay into the designated V-1 TFP Collections account shown in your Profile and Obligations payment instructions. Never pay into an unverified third-party account.',
  },
  {
    question: 'Do I need to bid, fund or borrow?',
    answer:
      'No. As a principal, you only link with suppliers, confirm valid invoices, and settle confirmed obligations on their due dates.',
  },
  {
    question: 'What if I pay late?',
    answer:
      'Financing repayment has a seven-calendar-day grace period. Any default charges depend on the financing agreement, and your on-time payment record may inform future risk assessments.',
  },
];

export const INVOICE_VALUE_TREND = [
  { month: 'Mar', ratio: 0.25 },
  { month: 'Apr', ratio: 0.4 },
  { month: 'May', ratio: 0.38 },
  { month: 'Jun', ratio: 0.56 },
  { month: 'Jul', ratio: 0.48 },
  { month: 'Aug', ratio: 0.72 },
  { month: 'Se', ratio: 0.68 },
  { month: 'Oc', ratio: 0.9 },
];
