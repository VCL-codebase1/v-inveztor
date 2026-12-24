export type PrincipalAccountStage = 'approved_empty' | 'approved';

export type PrincipalConfirmationStatus = 'to_confirm' | 'clarification_asked';
export type PrincipalDecisionOutcome = 'confirmed' | 'rejected';

export interface PrincipalPendingInvoice {
  id: string;
  invoiceNumber: string;
  vendorName: string;
  vendorInitials: string;
  vendorTone: 'cyan' | 'green' | 'amber' | 'purple';
  amount: number;
  dueDate: string; // DD/MM/YYYY
  waitingDays: number;
  remindersSent: number;
  status: PrincipalConfirmationStatus;
  poNumber: string;
  deliveryNoteRef: string;
  submittedDate: string;
  description: string;
  clarificationNote?: string;
}

export interface PrincipalHistoryItem {
  id: string;
  invoiceNumber: string;
  vendorName: string;
  vendorInitials: string;
  vendorTone: 'cyan' | 'green' | 'amber' | 'purple';
  amount: number;
  decidedDate: string;
  outcome: PrincipalDecisionOutcome;
  detail: string;
}

export interface PrincipalVendorLinkRequest {
  id: string;
  vendorName: string;
  vendorInitials: string;
  vendorTone: 'cyan' | 'green' | 'amber' | 'purple';
  rcNumber: string;
  tradesCount: number;
  paymentTermsDays: number;
  requestedDate: string;
}

export interface PrincipalLinkedVendor {
  id: string;
  vendorName: string;
  vendorInitials: string;
  vendorTone: 'cyan' | 'green' | 'amber' | 'purple';
  rcNumber: string;
  tradesCount: number;
  paymentTermsDays: number;
  linkedSince: string;
  totalConfirmedAmount: number;
}

export type PrincipalObligationStatus = 'due_soon' | 'overdue' | 'paid';

export interface PrincipalObligation {
  id: string;
  invoiceNumber: string;
  vendorName: string;
  vendorInitials: string;
  vendorTone: 'cyan' | 'green' | 'amber' | 'purple';
  amount: number;
  dueDate: string;
  daysLabel: string;
  status: PrincipalObligationStatus;
}

export interface PrincipalDocumentItem {
  id: string;
  title: string;
  subtitle: string;
  status: 'available' | 'processing';
  fileName: string;
}

export interface PrincipalAgreementItem {
  id: string;
  title: string;
  subtitle: string;
  status: 'accepted' | 'action_required';
  summary: string;
}

export type PrincipalNotificationCategory = 'Invoices' | 'Payments' | 'Vendors' | 'Account';

export interface PrincipalNotificationItem {
  id: string;
  title: string;
  subtitle: string;
  category: PrincipalNotificationCategory;
  unread: boolean;
  href?: string;
}

export interface PrincipalSupportTicket {
  id: string;
  ticketNumber: string;
  subject: string;
  status: 'resolved' | 'open';
}

export interface PrincipalTeamMember {
  id: string;
  name: string;
  initials: string;
  tone: 'blue' | 'purple' | 'green';
  role: string;
  email: string;
  permission: string;
}

export interface PrincipalSessionItem {
  id: string;
  device: string;
  location: string;
  isCurrent: boolean;
}

export interface PrincipalSettingsState {
  emailChannel: boolean;
  smsChannel: boolean;
  inAppChannel: boolean;
  newInvoicesNotice: boolean;
  paymentRemindersNotice: boolean;
  vendorLinkRequestsNotice: boolean;
  latePaymentNotices: boolean;
  twoFactorEnabled: boolean;
  loginAlertsEnabled: boolean;
}

export interface PrincipalCompanyProfile {
  legalName: string;
  industry: string;
  cacNumber: string;
  registeredAddress: string;
  confirmationEmail: string;
  authorisedSignatory: string;
  verificationDate: string;
  howJoined: string;
  howJoinedNote: string;
  designatedAccount: string;
}

export interface PrincipalPortalState {
  stage: PrincipalAccountStage;
  profile: PrincipalCompanyProfile;
  team: PrincipalTeamMember[];
  pendingInvoices: PrincipalPendingInvoice[];
  history: PrincipalHistoryItem[];
  linkRequests: PrincipalVendorLinkRequest[];
  linkedVendors: PrincipalLinkedVendor[];
  obligations: PrincipalObligation[];
  documents: PrincipalDocumentItem[];
  agreements: PrincipalAgreementItem[];
  notifications: PrincipalNotificationItem[];
  tickets: PrincipalSupportTicket[];
  sessions: PrincipalSessionItem[];
  settings: PrincipalSettingsState;
  onTimeRate: number;
  monthlyConfirmedLabel: string;
}
