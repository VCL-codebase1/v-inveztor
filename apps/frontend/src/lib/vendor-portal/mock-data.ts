import type {
  InvoiceItem,
  PrincipalItem,
  VerificationChecksState,
} from "./types";

/** Fallback identity when the onboarding draft has no company name yet. */
export const DEFAULT_VENDOR_NAME = "Nkiru Retail Ltd";

export const CHECKS_IN_REVIEW: VerificationChecksState = {
  businessInformation: "in_review",
  registrationDocuments: "in_review",
  taxAndVat: "in_review",
  businessLocation: "in_review",
  directorsShareholders: "in_review",
  contactPersons: "in_review",
  bankAccount: "in_review",
  guarantors: "in_review",
  transactionPin: "in_review",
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
  businessInfoSub: "Legal business name and industry classification",
  registrationDocsSub: "CAC certificate, Memorandum and Articles, status report",
  taxVatSub: "TIN and VAT registration verification",
  locationSub: "Operational address and verified utility bill",
  directorsSub: "Board of directors and shareholding structure",
  contactPersonsSub: "Designated company representative · Identity verified",
  bankSub: "Operational account · Commercial bank verification",
  guarantorsSub: "2 business guarantors · Identity and credit check",
  pinSub: "Created and encrypted",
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
    name: "Kano Mills Plc",
    rcNumber: "RC 0099321",
    email: "ap@kanomills.ng",
    sector: "Manufacturing",
    tradesCount: 7,
    usualPaymentTerms: "60 days",
    status: "approved",
    addedAt: "2026-06-12",
  },
  {
    id: "prn-lagos",
    name: "Lagos Retail Group",
    rcNumber: "RC 1788120",
    email: "finance@lagosretail.ng",
    sector: "Retail",
    tradesCount: 5,
    usualPaymentTerms: "60 days",
    status: "approved",
    addedAt: "2026-06-12",
  },
  {
    id: "prn-apex",
    name: "Apex Logistics",
    rcNumber: "RC 1432907",
    email: "accounts@apexlogistics.ng",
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
    id: "inv-0044",
    invoiceNumber: "INV-0044",
    principalId: "prn-lagos",
    principalName: "Lagos Retail Group",
    poNumber: "PO-88213",
    amountInNaira: "3200000",
    status: "pending_principal_confirmation",
    issueDate: "2026-12-14",
    dueDate: "2027-02-12",
    createdAt: "2026-12-14T09:20:00Z",
    remindersSentCount: 3,
    lastRemindedAt: "2026-12-19T08:00:00Z",
  }),
  inv({
    id: "inv-0043",
    invoiceNumber: "INV-0043",
    principalId: "prn-abc",
    principalName: "ABC Distribution",
    poNumber: "PO-77102",
    amountInNaira: "2455000",
    status: "approved_by_principal",
    issueDate: "2026-12-10",
    dueDate: "2027-02-08",
    createdAt: "2026-12-10T11:05:00Z",
    confirmedByName: "Ibrahim Danjuma",
    confirmedAt: "2026-12-12T10:30:00Z",
  }),
  inv({
    id: "inv-0041",
    invoiceNumber: "INV-0041",
    principalId: "prn-kano",
    principalName: "Kano Mills Plc",
    poNumber: "PO-66490",
    amountInNaira: "1500000",
    status: "live_auction",
    issueDate: "2026-12-05",
    dueDate: "2027-02-03",
    createdAt: "2026-12-05T13:40:00Z",
    publishedAt: "2026-12-08T09:00:00Z",
  }),
  inv({
    id: "inv-0039",
    invoiceNumber: "INV-0039",
    principalId: "prn-apex",
    principalName: "Apex Logistics",
    poNumber: "PO-55871",
    amountInNaira: "1850000",
    status: "rejected_by_principal",
    issueDate: "2026-11-28",
    dueDate: "2027-01-27",
    createdAt: "2026-11-28T15:10:00Z",
    rejectionReason: "Delivery note does not match PO quantities",
  }),
  inv({
    id: "inv-0036",
    invoiceNumber: "INV-0036",
    principalId: "prn-green",
    principalName: "Greenfield Agro",
    poNumber: "PO-44318",
    amountInNaira: "2200000",
    status: "live_auction",
    issueDate: "2026-11-20",
    dueDate: "2027-01-19",
    createdAt: "2026-11-20T10:15:00Z",
    publishedAt: "2026-11-24T09:00:00Z",
  }),
  inv({
    id: "inv-0035",
    invoiceNumber: "INV-0035",
    principalId: "prn-abc",
    principalName: "ABC Distribution",
    poNumber: "PO-43977",
    amountInNaira: "4100000",
    status: "active",
    issueDate: "2026-11-12",
    dueDate: "2027-01-11",
    createdAt: "2026-11-12T08:50:00Z",
    financierLabel: "Financier A-204",
  }),
  inv({
    id: "inv-0033",
    invoiceNumber: "INV-0033",
    principalId: "prn-kano",
    principalName: "Kano Mills Plc",
    poNumber: "PO-41230",
    amountInNaira: "980000",
    status: "funded",
    issueDate: "2026-11-04",
    dueDate: "2027-01-03",
    createdAt: "2026-11-04T12:25:00Z",
    financierLabel: "Financier C-118",
  }),
  inv({
    id: "inv-0031",
    invoiceNumber: "INV-0031",
    principalId: "prn-lagos",
    principalName: "Lagos Retail Group",
    poNumber: "PO-39904",
    amountInNaira: "2750000",
    status: "funded",
    issueDate: "2026-10-27",
    dueDate: "2026-12-26",
    createdAt: "2026-10-27T14:00:00Z",
    financierLabel: "Financier B-077",
  }),
  inv({
    id: "inv-0028",
    invoiceNumber: "INV-0028",
    principalId: "prn-apex",
    principalName: "Apex Logistics",
    poNumber: "PO-37115",
    amountInNaira: "3600000",
    status: "settled",
    issueDate: "2026-09-18",
    dueDate: "2026-11-17",
    createdAt: "2026-09-18T09:30:00Z",
    financierLabel: "Financier A-204",
  }),
  inv({
    id: "inv-0024",
    invoiceNumber: "INV-0024",
    principalId: "prn-green",
    principalName: "Greenfield Agro",
    poNumber: "PO-33786",
    amountInNaira: "1200000",
    status: "settled",
    issueDate: "2026-08-30",
    dueDate: "2026-10-29",
    createdAt: "2026-08-30T16:45:00Z",
    financierLabel: "Financier C-118",
  }),
];
