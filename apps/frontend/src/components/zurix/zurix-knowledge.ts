/**
 * ZurixAI knowledge base (front-end only for now).
 *
 * The assistant is context-aware: it reads the current route, shows what the
 * user is looking at ("You're on vendor onboarding") and offers relevant
 * starter questions. Replies are canned FAQ answers until the real model is
 * wired in; swap `answerFor` for an API call at that point.
 */

export interface ZurixContext {
  /** Completes the sentence "You're on …". */
  label: string;
  suggestions: [string, string, string];
  faq: FaqEntry[];
}

interface FaqEntry {
  match: RegExp;
  answer: string;
}

const COMMON_FAQ: FaqEntry[] = [
  {
    match: /\b(pin|password|otp|one[- ]?time)\b/i,
    answer:
      'ZurixAI and the V-Inveztor team will never ask for your PIN, password or one-time codes. Never share them with anyone.',
  },
  {
    match: /\b(fee|fees|charge|charges|cost)\b/i,
    answer:
      'Fees are shown clearly before you confirm any transaction, so you always see the full cost up front. For a breakdown on a specific invoice, open its details page.',
  },
  {
    match: /\b(verif|review|approve|approval|compliance|how long)\b/i,
    answer:
      "Our compliance team typically reviews submissions within 1–2 business days. We'll notify you by email and SMS the moment there is an update.",
  },
  {
    match: /\b(bid|bidding|auction|financier)\b/i,
    answer:
      'Once a principal confirms an invoice it goes to auction. Financiers place bids, and the vendor chooses the financier who funds the invoice.',
  },
  {
    match: /\b(settle|settlement|repay|repayment|paid|payment|maturity)\b/i,
    answer:
      'On the invoice due date the principal pays into the settlement account. The financier is repaid first and any balance is released to the vendor.',
  },
  {
    match: /\b(support|help|contact|human|agent)\b/i,
    answer:
      'You can reach the support team from the Support page in the menu. Open a ticket and someone will follow up with you.',
  },
];

const VENDOR_ONBOARDING: ZurixContext = {
  label: 'vendor onboarding',
  suggestions: [
    'Who can be a guarantor',
    'What documents do I upload?',
    'How does document scanning work',
  ],
  faq: [
    {
      match: /\bguarantor/i,
      answer:
        'You need two guarantors. Both must be business owners. Each provides their company details, a NIN slip or card, and a utility bill showing their residential address.',
    },
    {
      match: /\b(document|upload)/i,
      answer:
        "You'll upload your CAC certificate, Memorandum and Articles, status report, TIN and VAT registration, and a recent utility bill for your business address. Director and guarantor IDs are collected in later steps.",
    },
    {
      match: /\b(scan|scanning|read|fill)/i,
      answer:
        "Upload your documents first and we'll read them and fill in the form for you. You can check and correct everything before it's submitted.",
    },
  ],
};

const FINANCIER_INDIVIDUAL_ONBOARDING: ZurixContext = {
  label: 'individual financier onboarding',
  suggestions: [
    'What do I need to get verified?',
    'How do I fund my wallet?',
    'How are returns paid?',
  ],
  faq: [
    {
      match: /\b(need|verified|verify|id|document)/i,
      answer:
        "As an individual you'll provide your personal details, a valid government ID, proof of address and your bank account details. Your name must match your bank account.",
    },
    {
      match: /\b(fund|wallet|minimum|deposit)/i,
      answer:
        "Once you're verified you can fund your wallet by bank transfer. The minimum amount is shown on your wallet screen after verification.",
    },
    {
      match: /\b(return|returns|earn|interest|yield)/i,
      answer:
        'Returns come from the discount on the invoices you fund. When an invoice matures and the principal pays, your capital plus your return is credited to your wallet.',
    },
  ],
};

const FINANCIER_CORPORATE_ONBOARDING: ZurixContext = {
  label: 'corporate financier onboarding',
  suggestions: [
    'What documents does my company need?',
    'Who must be listed as a director?',
    'How do I fund my wallet?',
  ],
  faq: [
    {
      match: /\b(document|company|cac)/i,
      answer:
        "You'll upload your CAC certificate, Memorandum and Articles, status report, TIN, and a recent utility bill for your business address.",
    },
    {
      match: /\b(director|shareholder|owner)/i,
      answer:
        'List every director and every shareholder who owns 5% or more of the company. Each person provides valid identification.',
    },
    {
      match: /\b(fund|wallet|minimum|deposit)/i,
      answer:
        'Once your company is verified you can fund your wallet by bank transfer. The minimum amount is shown on your wallet screen after verification.',
    },
  ],
};

const MARKETPLACE_DASHBOARD: ZurixContext = {
  label: 'the V-Inveztor products page',
  suggestions: ['What is IDF?', 'How do I get started?', 'When is my account verified?'],
  faq: [
    {
      match: /\b(idf|invoice discounting)/i,
      answer:
        'IDF is the Invoice Discounting Facility. Vendors get cash against unpaid invoices from approved principals, and financiers fund those invoices to earn a return.',
    },
    {
      match: /\b(start|started|begin|onboard)/i,
      answer:
        'Pick a product on the Products page, choose how you want to use it (vendor or financier), and complete the onboarding steps. You can save and continue later at any time.',
    },
  ],
};

const VENDOR_PORTAL: ZurixContext = {
  label: 'your vendor portal',
  suggestions: ['How do I submit an invoice?', 'How does bidding work?', 'When do I get paid?'],
  faq: [
    {
      match: /\b(submit|invoice|upload)/i,
      answer:
        'Choose Submit invoice, pick an approved principal, enter the invoice details and attach the invoice, purchase order and delivery note. The principal then confirms it before it goes to auction.',
    },
    {
      match: /\b(principal)/i,
      answer:
        'A principal is an approved, blue-chip buyer you trade with. You must add one and have them verified before you can submit invoices.',
    },
  ],
};

const VENDOR_PAGE_LABELS: Record<string, string> = {
  dashboard: 'your vendor dashboard',
  profile: 'your profile',
  principals: 'the principals page',
  kyc: 'KYC & verification',
  invoices: 'the invoices page',
  bidding: 'the bidding page',
  financing: 'the financing page',
  accounts: 'accounts & wallet',
  transactions: 'the transactions page',
  documents: 'the documents page',
  notifications: 'your notifications',
  support: 'the support page',
  settings: 'your settings',
};

const PRINCIPAL_PORTAL: ZurixContext = {
  label: 'your principal portal',
  suggestions: [
    'What am I confirming?',
    'What if invoice details do not match?',
    'Where do I pay obligations?',
  ],
  faq: [
    {
      match: /\b(confirm|confirming|100%)/i,
      answer:
        'When you confirm an invoice, you acknowledge 100% of the invoice amount against the purchase order and delivery note. It then becomes eligible for financing review.',
    },
    {
      match: /\b(match|mismatch|discrepancy|reject|clarif)/i,
      answer:
        'If details do not match your purchase order or delivery note, ask for clarification or reject the invoice with a clear reason. Rejected invoices are blocked from financing.',
    },
    {
      match: /\b(pay|where|account|instruction|obligation)/i,
      answer:
        'Always settle confirmed obligations into the designated V-1 TFP Collections account listed in your Profile and Obligations payment instructions.',
    },
  ],
};

const PRINCIPAL_PAGE_LABELS: Record<string, string> = {
  dashboard: 'your principal dashboard',
  profile: 'your company profile',
  kyc: 'KYC & verification',
  'to-confirm': 'invoices to confirm',
  history: 'confirmation history',
  vendors: 'your vendors',
  obligations: 'your obligations',
  documents: 'your documents',
  notifications: 'your notifications',
  support: 'the support page',
  settings: 'your settings',
};

export function resolveContext(pathname: string | null): ZurixContext {
  const path = pathname ?? '';

  if (path === '/lpo' || path.startsWith('/lpo/'))
    return {
      label: 'LPO Financing',
      suggestions: [
        'How does bidding work?',
        'Where are my documents?',
        'Where can I see late fees?',
      ],
      faq: [
        {
          match: /bid|financier/i,
          answer: 'Open Bidding to compare financing costs. The earliest accepted bid wins a tie.',
        },
        {
          match: /document|verification/i,
          answer: 'Open Documents to review KYC files, agreements and purchase order packs.',
        },
        {
          match: /fee|cost|late/i,
          answer: 'Reports shows accrued late fees. Open Transactions to review collections.',
        },
        {
          match: /./,
          answer: 'Open Support for purchase order questions, or Disputes to report an issue.',
        },
      ],
    };
  if (path.startsWith('/onboarding/idf/vendor')) return VENDOR_ONBOARDING;
  if (path.startsWith('/onboarding/idf/financier/individual')) {
    return FINANCIER_INDIVIDUAL_ONBOARDING;
  }
  if (path.startsWith('/onboarding/idf/financier/corporate')) {
    return FINANCIER_CORPORATE_ONBOARDING;
  }
  if (path.startsWith('/vendors')) {
    const page = path.split('/')[2] ?? 'dashboard';
    return {
      ...VENDOR_PORTAL,
      label: VENDOR_PAGE_LABELS[page] ?? VENDOR_PORTAL.label,
    };
  }
  if (path.startsWith('/principals')) {
    const page = path.split('/')[2] ?? 'dashboard';
    return {
      ...PRINCIPAL_PORTAL,
      label: PRINCIPAL_PAGE_LABELS[page] ?? PRINCIPAL_PORTAL.label,
    };
  }
  return MARKETPLACE_DASHBOARD;
}

const FALLBACK =
  'I can explain fees, documents, bidding and settlement. For anything specific to your account, please contact the Support team.';

export function answerFor(question: string, context: ZurixContext): string {
  const entry =
    context.faq.find((e) => e.match.test(question)) ??
    COMMON_FAQ.find((e) => e.match.test(question));
  return entry?.answer ?? FALLBACK;
}
