export type VerificationCheckStatus =
  | "in_review"
  | "verified"
  | "action_required"
  | "rejected";

export interface VerificationChecksState {
  businessInformation: VerificationCheckStatus;
  registrationDocuments: VerificationCheckStatus;
  taxAndVat: VerificationCheckStatus;
  businessLocation: VerificationCheckStatus;
  directorsShareholders: VerificationCheckStatus;
  contactPersons: VerificationCheckStatus;
  bankAccount: VerificationCheckStatus;
  guarantors: VerificationCheckStatus;
  transactionPin: VerificationCheckStatus;
  supportingDocuments?: VerificationCheckStatus;
}

export interface OnboardingState {
  isVerified: boolean;
  completedActions: string[];
  action1Completed: boolean;
  action2Completed: boolean;
  action3Completed: boolean;
  action4Completed: boolean;
}

export type InvoiceStatus =
  | "pending_principal_confirmation"
  | "approved_by_principal"
  | "rejected_by_principal"
  | "live_auction"
  | "funded"
  | "active"
  | "matured"
  | "overdue"
  | "settled"
  | "withdrawn";

export interface LatePaymentSummary {
  isOverdue: boolean;
  daysLate: number;
  workingDaysLate: number;
  inGracePeriod: boolean;
  graceWorkingDays: number;
  defaultFeeNaira: number;
  dailyAccrualNaira: number;
  accruedPenaltyNaira: number;
}

export interface InvoiceItem {
  id: string;
  invoiceNumber: string;
  vendorId: string;
  vendorName?: string;
  principalId: string;
  principalName: string;
  poNumber: string;
  grnNumber?: string;
  currency: "NGN" | "USD";
  exchangeRate: string;
  amountInNaira: string;
  amountInDollars?: string;
  invoiceClass: string;
  paymentTerms: string;
  discountRatePercent: string;
  advanceRatePercent: string;
  financedAmount: string;
  platformFee: string;
  discountAmount: string;
  netPayout: string;
  issueDate: string;
  dueDate: string;
  deliveryDate?: string;
  goodsDescription?: string;
  invoiceDocumentUrl: string;
  deliveryNoteUrl?: string;
  declarationSigner: string;
  status: InvoiceStatus;
  effectiveStatus?: string;
  financedAmountEffective?: number;
  financierLabel?: string | null;
  latePayment?: LatePaymentSummary | null;
  confirmedByName?: string;
  confirmedAt?: string;
  rejectionReason?: string;
  remindersSentCount?: number;
  lastRemindedAt?: string;
  publishedAt?: string;
  /** Live-auction display data (mocked until the bidding API is wired). */
  bidsCount?: number;
  auctionClosesInSeconds?: number;
  createdAt: string;
}

export type PrincipalStatus =
  | "approved"
  | "under_review"
  | "action_required"
  | "invited"
  | "rejected"
  | "in_review";

/** A person at the principal's company who we email an invite to. */
export interface PrincipalContact {
  role: string;
  name: string;
  email: string;
  phone?: string;
}

/** A company already on the platform, as returned by the "check platform" lookup. */
export interface PlatformCompany {
  name: string;
  rcNumber: string;
  sector: string;
  /** Approved companies can be linked as principals; others cannot. */
  approved: boolean;
}

export interface PrincipalItem {
  id: string;
  principalId?: string;
  requestId?: string;
  name: string;
  rcNumber?: string;
  email?: string;
  sector?: string;
  usualPaymentTerms?: string;
  contacts?: PrincipalContact[];
  tradesCount?: number;
  invoicesCount?: number;
  status: PrincipalStatus;
  relationship?: string;
  note?: string;
  addedAt: string;
  remindersSentCount?: number;
  lastRemindedAt?: string;
  inviteSentAt?: string;
}

export type PreviewStage = "under_review" | "verified" | "active" | "active_overdue";

/**
 * Lifetime figures shown in the active-dashboard hero. The backend will own
 * these; until then they sit on top of the invoices held in the mock store.
 */
export interface PortfolioSnapshot {
  outstandingFinancing: number;
  totalFinancedYtd: number;
  invoicesFundedCount: number;
  weeklyChangePercent: number;
  /** Set when a funded invoice is past its maturity date and unpaid. */
  overdue?: {
    invoiceNumber: string;
    principalName: string;
    daysOverdue: number;
    lateFeeNaira: number;
  };
}

export interface VendorPortalState {
  stage: PreviewStage;
  checks: VerificationChecksState;
  onboarding: OnboardingState;
  invoices: InvoiceItem[];
  principals: PrincipalItem[];
  portfolio?: PortfolioSnapshot;
  unreadNotifications: number;
}

export type ActionId = "action_1" | "action_2" | "action_3" | "action_4";
