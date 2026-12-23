export const INDIVIDUAL_STORAGE_KEY = "idf-financier-individual";

export type FinancierIndividualDraft = {
  step: number;
  submitted: boolean;
  agreed: boolean;
  ninFile: string;
  title: string;
  fullName: string;
  dateOfBirth: string;
  occupation: string;
  utilityBillFile: string;
  residentialAddress: string;
  nipost: string;
  sourceOfFunds: string;
  proofOfFundsFile: string;
  tin: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  accountVerified: boolean;
  pin: string;
  confirmPin: string;
};

export function emptyIndividualDraft(): FinancierIndividualDraft {
  return {
    step: 1,
    submitted: false,
    agreed: false,
    ninFile: "",
    title: "",
    fullName: "",
    dateOfBirth: "",
    occupation: "",
    utilityBillFile: "",
    residentialAddress: "",
    nipost: "",
    sourceOfFunds: "",
    proofOfFundsFile: "",
    tin: "",
    bankName: "",
    accountNumber: "",
    accountName: "",
    accountVerified: false,
    pin: "",
    confirmPin: "",
  };
}

export function loadIndividualDraft(): FinancierIndividualDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(INDIVIDUAL_STORAGE_KEY);
    if (!raw) return null;
    return { ...emptyIndividualDraft(), ...(JSON.parse(raw) as FinancierIndividualDraft) };
  } catch {
    return null;
  }
}

export function saveIndividualDraft(draft: FinancierIndividualDraft) {
  window.localStorage.setItem(INDIVIDUAL_STORAGE_KEY, JSON.stringify(draft));
}
