export const navLinks = [
  { href: '/', label: 'Home' },
  { href: '/financing-solutions', label: 'Financing solutions' },
  { href: '/venture-funds', label: 'Venture Funds' },
  { href: '/creditcheck', label: 'Zurix AI' },
  { href: '/borrowers', label: 'For Borrowers' },
  { href: '/financiers', label: 'For Financiers' },
  { href: '/resources', label: 'Resources' },
] as const;

export const pathCards = [
  {
    title: "I'm looking for funding",
    body: 'Explore financing options for personal needs, business operations and expansion.',
    cta: 'Find funding',
    href: '/signup',
    icon: 'funding',
  },
  {
    title: 'I provide capital',
    body: 'Connect with prospective borrowers, review funding requests and manage a portfolio.',
    cta: 'Become a financier',
    href: '/signup',
    icon: 'capital',
  },
  {
    title: "I'm an investor",
    body: 'Discover venture investment opportunities and engage with businesses seeking equity.',
    cta: 'Explore opportunities',
    href: '/venture-funds',
    icon: 'invest',
  },
  {
    title: "I'm building a business",
    body: 'Build your business profile and explore pathways to funding and investment readiness.',
    cta: 'Check your credit profile',
    href: '/creditcheck',
    icon: 'business',
  },
] as const;

export const products = [
  {
    brand: 'idf',
    approval: 'approved',
    title: 'Invoice Discounting',
    body: 'Convert outstanding invoices into accessible working capital without waiting for customers to pay.',
  },
  {
    brand: 'lpo',
    approval: 'approved',
    title: 'Purchase Order Financing',
    body: 'Access funding to execute confirmed purchase orders and supply contracts.',
  },
  {
    brand: 'quirent',
    approval: 'planned',
    title: 'Rent Financing',
    body: 'Access flexible financing for residential and commercial rental obligations.',
  },
  {
    brand: 'quicksal',
    approval: 'planned',
    title: 'Salary Advance',
    body: 'Access short-term financing against eligible salary income.',
  },
  {
    brand: 'wocap',
    approval: 'planned',
    title: 'Working Capital Financing',
    body: 'Finance daily business operations, short-term obligations and business expansion.',
  },
  {
    brand: 'schain',
    approval: 'planned',
    title: 'Supply Chain Financing',
    body: 'Improve liquidity across supplier, distributor and corporate buyer networks.',
  },
  {
    brand: 'invento',
    approval: 'planned',
    title: 'Inventory Financing',
    body: 'Finance stock purchases, inventory replenishment and merchandise requirements.',
  },
  {
    brand: 'equip',
    approval: 'planned',
    title: 'Equipment Financing',
    body: 'Acquire industrial machinery, scientific equipment, technology and productive assets.',
  },
  {
    brand: 'quiod',
    approval: 'planned',
    title: 'Logistics Financing',
    body: 'Access funding for transportation, freight, distribution and logistics operations.',
  },
  {
    brand: 'invento',
    approval: 'planned',
    title: 'Agro Financing',
    body: 'Finance agricultural production, inputs, processing and agricultural value chains.',
  },
  {
    brand: 'quiod',
    approval: 'planned',
    title: 'Import & Export Financing',
    body: 'Access trade financing for eligible international commercial transactions.',
  },
  {
    brand: 'renew',
    approval: 'planned',
    title: 'Renewable & Clean Energy Finance',
    body: 'Finance solar installations, energy storage and other eligible clean energy projects.',
  },
  {
    brand: 'vinsure',
    approval: 'planned',
    title: 'Asset Insurance Finance',
    body: 'Spread eligible insurance premium payments through structured financing.',
  },
] as const;

export const steps = [
  {
    n: '01',
    title: 'Create an account',
    body: 'Register as an individual, SME, corporate or entrepreneur.',
  },
  {
    n: '02',
    title: 'Complete verification',
    body: 'Complete applicable KYC, KYB and identity verification.',
  },
  {
    n: '03',
    title: 'Select a financing instrument',
    body: 'Choose the appropriate product and funding amount.',
  },
  {
    n: '04',
    title: 'Submit supporting documents',
    body: 'Upload financial and transaction-related documents.',
  },
  {
    n: '05',
    title: 'Credit assessment',
    body: 'Zurix AI evaluates the applicant using available authorised data.',
  },
  {
    n: '06',
    title: 'Financier matchmaking',
    body: 'Eligible funding requests are matched with suitable financiers.',
  },
] as const;

export const faqs = [
  {
    q: 'What is V-Inveztor?',
    a: 'V-Inveztor is a digital, multi-instrument financing marketplace connecting individuals, SMEs, corporates, supply-chain vendors, entrepreneurs and startups with financiers, financial institutions, alternative lenders and equity investors.',
  },
  {
    q: 'Does a funding match mean my application is approved?',
    a: "A funding match is an indicative product suggestion. Approval depends on verification, credit assessment and the financier's review.",
  },
  {
    q: 'Who can use V-Inveztor?',
    a: 'Individuals, SMEs, corporates, supply-chain vendors, entrepreneurs and startups can create one account and choose the products they need.',
  },
  {
    q: 'How is my credit profile assessed?',
    a: 'Zurix AI evaluates financial health, creditworthiness and borrowing capacity using authorised financial and identity information.',
  },
  {
    q: 'Can I invest in businesses through V-Inveztor?',
    a: 'Investors can discover venture opportunities and engage with businesses that are seeking equity through Venture Funds.',
  },
] as const;
