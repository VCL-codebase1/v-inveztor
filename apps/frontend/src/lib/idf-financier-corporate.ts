import {
  createId,
  emptyContact,
  emptyDirector,
  emptyShareholder,
  type ContactPerson,
  type Director,
  type Shareholder,
} from "@/lib/idf-vendor-onboarding";

export const CORPORATE_STORAGE_KEY = "idf-financier-corporate";

export type FinancierCorporateDraft = {
  step: number;
  submitted: boolean;
  agreed: boolean;
  legalName: string;
  tradingName: string;
  industry: string;
  businessEmail: string;
  registeredAddress: string;
  cacFile: string;
  memorandumFile: string;
  statusReportFile: string;
  annualReturnsFile: string;
  cacNumber: string;
  tin: string;
  vatNumber: string;
  utilityBillFile: string;
  operationalAddress: string;
  sameAsRegistered: boolean;
  nipost: string;
  directors: Director[];
  shareholders: Shareholder[];
  signatories: ContactPerson[];
  sourceOfFunds: string;
  proofOfFundsFile: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  accountVerified: boolean;
  pin: string;
  confirmPin: string;
};

export function emptyCorporateDraft(): FinancierCorporateDraft {
  return {
    step: 1,
    submitted: false,
    agreed: false,
    legalName: "",
    tradingName: "",
    industry: "Distribution & FMCG",
    businessEmail: "",
    registeredAddress: "",
    cacFile: "",
    memorandumFile: "",
    statusReportFile: "",
    annualReturnsFile: "",
    cacNumber: "",
    tin: "",
    vatNumber: "",
    utilityBillFile: "",
    operationalAddress: "",
    sameAsRegistered: false,
    nipost: "",
    directors: [emptyDirector("director-1")],
    shareholders: [emptyShareholder("shareholder-1")],
    signatories: [emptyContact("signatory-1")],
    sourceOfFunds: "",
    proofOfFundsFile: "",
    bankName: "",
    accountNumber: "",
    accountName: "",
    accountVerified: false,
    pin: "",
    confirmPin: "",
  };
}

export function loadCorporateDraft(): FinancierCorporateDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CORPORATE_STORAGE_KEY);
    if (!raw) return null;
    return { ...emptyCorporateDraft(), ...(JSON.parse(raw) as FinancierCorporateDraft) };
  } catch {
    return null;
  }
}

export function saveCorporateDraft(draft: FinancierCorporateDraft) {
  window.localStorage.setItem(CORPORATE_STORAGE_KEY, JSON.stringify(draft));
}

export { createId, emptyContact, emptyDirector, emptyShareholder };
