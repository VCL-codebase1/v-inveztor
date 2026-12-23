import type {
  InvoiceItem,
  PlatformCompany,
  PortfolioSnapshot,
  PrincipalItem,
  VerificationChecksState,
} from "./types";

/** Fallback identity when the onboarding draft has no company name yet. */
export const DEFAULT_VENDOR_NAME = "Nkiru Retail Ltd";

export const CHECKS_IN_REVIEW: VerificationChecksState = {
  businessInformation: "in_review",
  registrationDocuments: "in_review",
  taxAndVat: "verified",
  businessLocation: "in_review",
  directorsShareholders: "verified",
  contactPersons: "verified",
  bankAccount: "verified",
  guarantors: "verified",
  transactionPin: "verified",
};

export const CHECKS_VERIFIED: VerificationChecksState = {
  businessInformation: "verified",
  registrationDocuments: "verified",
  taxAndVat: "verified",
  businessLocation: "verified",
  directorsShareholders: "verified",
  contactPersons: "verified",
  bankAccount: "verified",
  guarantors: "verified",
  transactionPin: "verified",
};

/** Subtitles shown under each compliance check on the under-review dashboard. */
export const CHECK_DETAILS = {
  businessInfoSub: "Nkiru Retail Ltd · Distribution & FMCG",
  registrationDocsSub: "CAC certificate, Memorandum and Articles, status report",
  taxVatSub: "TIN and VAT registration number",
  locationSub: "Operational address, NIPOST code, utility bill",
  directorsSub: "Nkiru Obi · Chidi Eze",
  contactPersonsSub: "Nkiru Obi · NIN verified",
  bankSub: "Operational account · name verified",
  guarantorsSub: "2 business owners · NIN verified",
  pinSub: "Created",
};

/** Business profile shown on the vendor Profile page (mocked until the profile API is wired). */
export const VENDOR_PROFILE = {
  legalName: "Nkiru Retail Ltd",
  industry: "Distribution & FMCG",
  cacNumber: "RC \u2022\u2022\u2022\u2022567",
  tin: "\u2022\u2022\u2022\u2022\u2022\u2022\u20224521",
  address: "14 Admiralty Way, Lekki, Lagos",
  email: "finance@nkiruretail.com",
  approvedOn: "2 Oct 2026",
  people: [
    { name: "Nkiru Obi", detail: "Director & shareholder \u00b7 Managing Director \u00b7 60%" },
    { name: "Chidi Eze", detail: "Shareholder \u00b7 40%" },
    { name: "Amaka Okoye", detail: "Representative \u00b7 Finance Manager" },
  ],
  bank: {
    bankName: "Access Bank",
    accountName: "Nkiru Retail Ltd",
    maskedNumber: "\u2022\u2022\u2022\u2022\u20226789",
    kind: "Operational Account",
  },
  guarantors: [
    { name: "Emeka Danjuma", detail: "Business associate \u00b7 ID verified" },
    { name: "Ifeoma Nwosu", detail: "Business partner \u00b7 ID verified" },
  ],
};

/** Companies a vendor can link as a principal (read-only directory). */
export const PRINCIPAL_DIRECTORY: PrincipalItem[] = [
  {
    id: "prn-abc",
    name: "ABC Distribution",
    rcNumber: "RC 1204455",
    email: "payables@abcdistribution.ng",
    sector: "Distribution & Logistics",
    tradesCount: 11,
    usualPaymentTerms: "60 days",
    status: "approved",
    addedAt: "2026-06-12",
  },
  {
    id: "prn-kano",
    name: "Delta Logistics",
    rcNumber: "RC 0099321",
    email: "ap@deltalogistics.ng",
    sector: "Manufacturing",
    tradesCount: 7,
    usualPaymentTerms: "60 days",
    status: "approved",
    addedAt: "2026-06-12",
  },
  {
    id: "prn-lagos",
    name: "Lagos Freight Co.",
    rcNumber: "RC 1788120",
    email: "finance@lagosfreight.ng",
    sector: "Retail",
    tradesCount: 5,
    usualPaymentTerms: "60 days",
    status: "approved",
    addedAt: "2026-06-12",
  },
  {
    id: "prn-apex",
    name: "Nkiru Retail HQ",
    rcNumber: "RC 1432907",
    email: "accounts@nkiruretail.ng",
    sector: "Logistics",
    tradesCount: 4,
    usualPaymentTerms: "60 days",
    status: "approved",
    addedAt: "2026-06-12",
  },
  {
    id: "prn-green",
    name: "Greenfield Agro",
    rcNumber: "RC 1650044",
    email: "ap@greenfieldagro.ng",
    sector: "Agriculture",
    tradesCount: 3,
    usualPaymentTerms: "60 days",
    status: "approved",
    addedAt: "2026-06-12",
  },
];

/** Principals in the middle of onboarding (shown on the active vendor's list). */
export const PRINCIPALS_IN_PROGRESS: PrincipalItem[] = [
  {
    id: "prn-greenfield-review",
    name: "Greenfield Brewers Plc",
    rcNumber: "RC 1730218",
    email: "ap@greenfieldbrewers.ng",
    sector: "Manufacturing",
    tradesCount: 0,
    status: "under_review",
    relationship: "KYC submitted · compliance reviewing",
    addedAt: "2026-12-12",
  },
  {
    id: "prn-greenfield-invited",
    name: "Greenfield Brewers Plc",
    rcNumber: "RC 1730218",
    email: "procurement@apexoil.com",
    sector: "Manufacturing",
    tradesCount: 0,
    status: "invited",
    addedAt: "2026-12-21",
  },
];

/**
 * Companies the "check platform" lookup can find. Approved ones can be linked
 * straight away; the rest are known to compliance but not eligible.
 */
export const PLATFORM_COMPANIES: PlatformCompany[] = [
  ...PRINCIPAL_DIRECTORY.map((p) => ({
    name: p.name,
    rcNumber: p.rcNumber ?? "",
    sector: p.sector ?? "",
    approved: true,
  })),
  { name: "Apex Oil & Gas Ltd", rcNumber: "RC 100006", sector: "Energy", approved: true },
  { name: "Northern Mills Ltd", rcNumber: "RC 100004", sector: "Food processing", approved: false },
];

function inv(
  partial: Pick<
    InvoiceItem,
    | "id"
    | "invoiceNumber"
    | "principalId"
    | "principalName"
    | "poNumber"
    | "amountInNaira"
    | "status"
    | "issueDate"
    | "dueDate"
    | "createdAt"
  > &
    Partial<InvoiceItem>,
): InvoiceItem {
  const amount = parseFloat(partial.amountInNaira);
  const advance = 80;
  const financed = Math.round(amount * (advance / 100));
  const discount = Math.round(financed * 0.025);
  const fee = Math.round(financed * 0.005);
  return {
    vendorId: "vendor-demo",
    vendorName: DEFAULT_VENDOR_NAME,
    currency: "NGN",
    exchangeRate: "1",
    invoiceClass: "Trade receivable",
    paymentTerms: "Net 60",
    discountRatePercent: "2.5",
    advanceRatePercent: String(advance),
    financedAmount: String(financed),
    platformFee: String(fee),
    discountAmount: String(discount),
    netPayout: String(financed - discount - fee),
    invoiceDocumentUrl: "#",
    declarationSigner: DEFAULT_VENDOR_NAME,
    financierLabel: null,
    ...partial,
  };
}

export const SEED_INVOICES: InvoiceItem[] = [
  inv({
    id: "inv-0043",
    invoiceNumber: "INV-0043",
    principalId: "prn-abc",
    principalName: "ABC Distribution",
    poNumber: "PO-77102",
    amountInNaira: "2450000",
    status: "approved_by_principal",
    issueDate: "2026-10-05",
    dueDate: "2026-12-04",
    createdAt: "2026-10-05T11:05:00Z",
    confirmedByName: "Ibrahim Danjuma",
    confirmedAt: "2026-10-07T10:30:00Z",
  }),
  inv({
    id: "inv-0044",
    invoiceNumber: "INV-0044",
    principalId: "prn-lagos",
    principalName: "Lagos Freight Co.",
    poNumber: "PO-88213",
    amountInNaira: "960000",
    status: "pending_principal_confirmation",
    issueDate: "2026-10-08",
    dueDate: "2026-12-07",
    createdAt: "2026-10-08T09:20:00Z",
    remindersSentCount: 3,
    lastRemindedAt: "2026-10-12T08:00:00Z",
  }),
  inv({
    id: "inv-0041",
    invoiceNumber: "INV-0041",
    principalId: "prn-kano",
    principalName: "Delta Logistics",
    poNumber: "PO-66490",
    amountInNaira: "1800000",
    status: "live_auction",
    issueDate: "2026-10-01",
    dueDate: "2026-11-30",
    createdAt: "2026-10-01T13:40:00Z",
    publishedAt: "2026-10-09T09:00:00Z",
    bidsCount: 3,
    auctionClosesInSeconds: 4 * 3600 + 12 * 60 + 30,
  }),
  inv({
    id: "inv-0038",
    invoiceNumber: "INV-0038",
    principalId: "prn-abc",
    principalName: "ABC Distribution",
    poNumber: "PO-52004",
    amountInNaira: "3200000",
    status: "live_auction",
    issueDate: "2026-09-26",
    dueDate: "2026-11-25",
    createdAt: "2026-09-26T10:15:00Z",
    publishedAt: "2026-10-02T09:00:00Z",
    bidsCount: 5,
    auctionClosesInSeconds: 0,
  }),
  inv({
    id: "inv-0039",
    invoiceNumber: "INV-0039",
    principalId: "prn-apex",
    principalName: "Nkiru Retail HQ",
    poNumber: "PO-55871",
    amountInNaira: "610000",
    status: "rejected_by_principal",
    issueDate: "2026-09-28",
    dueDate: "2026-11-27",
    createdAt: "2026-09-28T15:10:00Z",
    rejectionReason: "Duplicate PO reference",
  }),
  inv({
    id: "inv-0036",
    invoiceNumber: "INV-0036",
    principalId: "prn-green",
    principalName: "Greenfield Agro",
    poNumber: "PO-44318",
    amountInNaira: "2100000",
    status: "funded",
    issueDate: "2026-08-10",
    dueDate: "2026-10-08",
    createdAt: "2026-08-10T08:50:00Z",
    financierLabel: "Financier A-204",
  }),
  inv({
    id: "inv-0033",
    invoiceNumber: "INV-0033",
    principalId: "prn-kano",
    principalName: "Delta Logistics",
    poNumber: "PO-41230",
    amountInNaira: "980000",
    status: "funded",
    issueDate: "2026-08-15",
    dueDate: "2026-10-13",
    createdAt: "2026-08-15T12:25:00Z",
    financierLabel: "Financier C-118",
  }),
  inv({
    id: "inv-0031",
    invoiceNumber: "INV-0031",
    principalId: "prn-kano",
    principalName: "Delta Logistics",
    poNumber: "PO-39904",
    amountInNaira: "2750000",
    status: "settled",
    issueDate: "2026-07-27",
    dueDate: "2026-09-25",
    createdAt: "2026-07-27T14:00:00Z",
    financierLabel: "Financier B-077",
  }),
];

/** Lifetime figures behind the active-dashboard hero (matches the approved design). */
export const SEED_PORTFOLIO: PortfolioSnapshot = {
  outstandingFinancing: 18_400_000,
  totalFinancedYtd: 142_000_000,
  invoicesFundedCount: 14,
  weeklyChangePercent: 4.2,
};

export const SEED_PORTFOLIO_OVERDUE: PortfolioSnapshot = {
  ...SEED_PORTFOLIO,
  overdue: {
    invoiceNumber: "INV-0031",
    principalName: "Delta Logistics",
    daysOverdue: 7,
    lateFeeNaira: 42_000,
  },
};
