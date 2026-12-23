export const ONBOARDING_STORAGE_KEY = "idf-vendor-onboarding";

export type UploadedFileName = string;

export type Director = {
  id: string;
  ninFile: UploadedFileName;
  utilityFile: UploadedFileName;
  fullName: string;
  position: string;
  email: string;
  phone: string;
  bvn: string;
  pep: string;
  authorisedSignatory: boolean;
};

export type Shareholder = {
  id: string;
  fullName: string;
  shareholding: string;
  email: string;
  phone: string;
  bvn: string;
  pep: string;
};

export type ContactPerson = {
  id: string;
  directorId: string;
  title: string;
  fullName: string;
  position: string;
  phone: string;
  email: string;
  address: string;
  nipost: string;
};

export type Guarantor = {
  id: string;
  ninFile: UploadedFileName;
  utilityFile: UploadedFileName;
  companyName: string;
  companyAddress: string;
  companyNipost: string;
  fullName: string;
  relationship: string;
  phone: string;
  email: string;
  residentialAddress: string;
  nipost: string;
};

export type VendorOnboardingDraft = {
  step: number;
  submitted: boolean;
  legalName: string;
  tradingName: string;
  industry: string;
  businessEmail: string;
  registeredAddress: string;
  cacFile: UploadedFileName;
  memorandumFile: UploadedFileName;
  statusReportFile: UploadedFileName;
  annualReturnsFile: UploadedFileName;
  cacNumber: string;
  tin: string;
  vatNumber: string;
  utilityBillFile: UploadedFileName;
  operationalAddress: string;
  sameAsRegistered: boolean;
  nipost: string;
  directors: Director[];
  shareholders: Shareholder[];
  contacts: ContactPerson[];
  bankName: string;
  accountNumber: string;
  accountName: string;
  accountVerified: boolean;
  guarantors: [Guarantor, Guarantor];
  pin: string;
  confirmPin: string;
};

export function createId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function emptyDirector(id = createId()): Director {
  return {
    id,
    ninFile: "",
    utilityFile: "",
    fullName: "",
    position: "",
    email: "",
    phone: "",
    bvn: "",
    pep: "",
    authorisedSignatory: false,
  };
}

export function emptyShareholder(id = createId()): Shareholder {
  return {
    id,
    fullName: "",
    shareholding: "",
    email: "",
    phone: "",
    bvn: "",
    pep: "",
  };
}

export function emptyContact(id = createId()): ContactPerson {
  return {
    id,
    directorId: "",
    title: "",
    fullName: "",
    position: "",
    phone: "",
    email: "",
    address: "",
    nipost: "",
  };
}

export function emptyGuarantor(id = createId()): Guarantor {
  return {
    id,
    ninFile: "",
    utilityFile: "",
    companyName: "",
    companyAddress: "",
    companyNipost: "",
    fullName: "",
    relationship: "",
    phone: "",
    email: "",
    residentialAddress: "",
    nipost: "",
  };
}

export function emptyDraft(): VendorOnboardingDraft {
  return {
    step: 1,
    submitted: false,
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
    contacts: [emptyContact("contact-1")],
    bankName: "",
    accountNumber: "",
    accountName: "",
    accountVerified: false,
    guarantors: [emptyGuarantor("guarantor-1"), emptyGuarantor("guarantor-2")],
    pin: "",
    confirmPin: "",
  };
}

export function isWeakPin(pin: string) {
  if (!/^\d{4}$/.test(pin)) return true;
  if (/^(\d)\1{3}$/.test(pin)) return true;
  const digits = pin.split("").map(Number);
  const ascending = digits.every((digit, index) =>
    index === 0 ? true : digit === digits[index - 1]! + 1,
  );
  const descending = digits.every((digit, index) =>
    index === 0 ? true : digit === digits[index - 1]! - 1,
  );
  return ascending || descending;
}

export function loadDraft(): VendorOnboardingDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ONBOARDING_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as VendorOnboardingDraft;
    return { ...emptyDraft(), ...parsed };
  } catch {
    return null;
  }
}

export function saveDraft(draft: VendorOnboardingDraft) {
  window.localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(draft));
}

export function shareholdingTotal(shareholders: Shareholder[]) {
  return shareholders.reduce((sum, item) => {
    const value = Number(item.shareholding);
    return sum + (Number.isFinite(value) ? value : 0);
  }, 0);
}
