export const navLinks = [
  { href: "/", label: "Home" },
  { href: "/financing-solutions", label: "Financing Solutions" },
  { href: "/venture-funds", label: "Venture Funds" },
  { href: "/creditcheck", label: "CreditCheck" },
  { href: "/borrowers", label: "Borrowers" },
  { href: "/financiers", label: "Financiers" },
  { href: "/investors", label: "Investors" },
  { href: "/resources", label: "Resources" },
] as const;

export const pathCards = [
  {
    title: "I'm looking for funding",
    body: "Explore financing options for personal needs, business operations and expansion.",
    cta: "Find funding",
    href: "/signup",
    icon: "funding",
  },
  {
    title: "I provide capital",
    body: "Connect with prospective borrowers, review funding requests and manage a portfolio.",
    cta: "Become a financier",
    href: "/signup",
    icon: "capital",
  },
  {
    title: "I'm an investor",
    body: "Discover venture investment opportunities and engage with businesses seeking equity.",
    cta: "Explore opportunities",
    href: "/venture-funds",
    icon: "invest",
  },
  {
    title: "I'm building a business",
    body: "Build your business profile and explore pathways to funding and investment readiness.",
    cta: "Check your credit profile",
    href: "/creditcheck",
    icon: "business",
  },
] as const;

export const products = [
  {
    brand: "idf",
    title: "Invoice Discounting / Factoring",
    body: "Convert outstanding invoices into accessible working capital without waiting for customers to pay.",
  },
  {
    brand: "lpo",
    title: "LPO / PO Financing",
    body: "Access funding to execute confirmed purchase orders and supply contracts.",
  },
  {
    brand: "quirent",
    title: "Rent Financing",
    body: "Access flexible financing for residential and commercial rental obligations.",
  },
  {
    brand: "quicksal",
    title: "Salary Advance",
    body: "Access short-term financing against eligible salary income.",
  },
  {
    brand: "quicksal",
    title: "Working Capital Financing",
    body: "Finance daily business operations, short-term obligations and business expansion.",
  },
  {
    brand: "lpo",
    title: "Supply Chain Financing",
    body: "Improve liquidity across supplier, distributor and corporate buyer networks.",
  },
  {
    brand: "quirent",
    title: "Inventory Financing",
    body: "Finance stock purchases, inventory replenishment and merchandise requirements.",
  },
  {
    brand: "quicksal",
    title: "Equipment Financing",
    body: "Acquire industrial machinery, scientific equipment, technology and productive assets.",
  },
  {
    brand: "quicksal",
    title: "Logistics Financing",
    body: "Access funding for transportation, freight, distribution and logistics operations.",
  },
  {
    brand: "lpo",
    title: "Agro Financing",
    body: "Finance agricultural production, inputs, processing and agricultural value chains.",
  },
  {
    brand: "quirent",
    title: "Import & Export Financing",
    body: "Access trade financing for eligible international commercial transactions.",
  },
  {
    brand: "quicksal",
    title: "Renewable & Clean Energy Finance",
    body: "Finance solar installations, energy storage and other eligible clean energy projects.",
  },
  {
    brand: "quicksal",
    title: "Asset Insurance Finance",
    body: "Spread eligible insurance premium payments through structured financing.",
  },
] as const;

export const steps = [
  {
    n: "01",
    title: "Create an account",
    body: "Register as an individual, SME, corporate or entrepreneur.",
  },
  {
    n: "02",
    title: "Complete verification",
    body: "Complete applicable KYC, KYB and identity verification.",
  },
  {
    n: "03",
    title: "Select a financing instrument",
    body: "Choose the appropriate product and funding amount.",
  },
  {
    n: "04",
    title: "Submit supporting documents",
    body: "Upload financial and transaction-related documents.",
  },
  {
    n: "05",
    title: "Credit assessment",
    body: "CREDCHECK evaluates the applicant using available authorised data.",
  },
  {
    n: "06",
    title: "Financier matchmaking",
    body: "Eligible funding requests are matched with suitable financiers.",
  },
] as const;

export const faqs = [
  {
    q: "What is V-Inveztor?",
    a: "V-Inveztor is a digital, multi-instrument financing marketplace connecting individuals, SMEs, corporates, supply-chain vendors, entrepreneurs and startups with financiers, financial institutions, alternative lenders and equity investors.",
  },
  {
    q: "Does a funding match mean my application is approved?",
    a: "A funding match is an indicative product suggestion. Approval depends on verification, credit assessment and the financier's review.",
  },
  {
    q: "Who can use V-Inveztor?",
    a: "Individuals, SMEs, corporates, supply-chain vendors, entrepreneurs and startups can create one account and choose the products they need.",
  },
  {
    q: "How is my credit profile assessed?",
    a: "VERI-CHEK evaluates financial health, creditworthiness and borrowing capacity using authorised financial and identity information.",
  },
  {
    q: "Can I invest in businesses through V-Inveztor?",
    a: "Investors can discover venture opportunities and engage with businesses that are seeking equity through Venture Funds.",
  },
] as const;
