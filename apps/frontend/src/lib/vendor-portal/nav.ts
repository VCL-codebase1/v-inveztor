export const VENDOR_BASE = '/vendors';

/**
 * TEMPORARY (UI review): keeps every sidebar page reachable before compliance
 * approval so the screens can be reviewed. Items marked `lockedUntilVerified`
 * are only locked for unverified vendors once this is switched back to `false`.
 */
export const UNLOCK_ALL_NAV_FOR_UI_REVIEW = true;

export interface VendorNavItem {
  href: string;
  label: string;
  icon:
    | 'dashboard'
    | 'profile'
    | 'principals'
    | 'kyc'
    | 'invoices'
    | 'bidding'
    | 'financing'
    | 'accounts'
    | 'transactions'
    | 'documents'
    | 'notifications'
    | 'support'
    | 'settings';
  /** Locked until the vendor account is approved by compliance. */
  lockedUntilVerified?: boolean;
  /** Larger row used for the primary group. */
  primary?: boolean;
}

export interface VendorNavGroup {
  label?: string;
  items: VendorNavItem[];
}

export const VENDOR_NAV: VendorNavGroup[] = [
  {
    items: [
      { href: '/vendors/dashboard', label: 'Dashboard', icon: 'dashboard', primary: true },
      { href: '/vendors/profile', label: 'Profile', icon: 'profile', primary: true },
      {
        href: '/vendors/principals',
        label: 'Principals',
        icon: 'principals',
        primary: true,
        lockedUntilVerified: true,
      },
      { href: '/vendors/kyc', label: 'KYC', icon: 'kyc', primary: true },
    ],
  },
  {
    label: 'Trading',
    items: [
      { href: '/vendors/invoices', label: 'Invoices', icon: 'invoices', lockedUntilVerified: true },
      { href: '/vendors/bidding', label: 'Bidding', icon: 'bidding', lockedUntilVerified: true },
      {
        href: '/vendors/financing',
        label: 'Financing',
        icon: 'financing',
        lockedUntilVerified: true,
      },
    ],
  },
  {
    label: 'Money',
    items: [
      {
        href: '/vendors/accounts',
        label: 'Accounts & wallet',
        icon: 'accounts',
        lockedUntilVerified: true,
      },
      {
        href: '/vendors/transactions',
        label: 'Transactions',
        icon: 'transactions',
        lockedUntilVerified: true,
      },
    ],
  },
  {
    label: 'General',
    items: [
      { href: '/vendors/documents', label: 'Documents', icon: 'documents' },
      { href: '/vendors/notifications', label: 'Notifications', icon: 'notifications' },
      { href: '/vendors/support', label: 'Support', icon: 'support' },
      { href: '/vendors/settings', label: 'Settings', icon: 'settings' },
    ],
  },
];

export type LockedFeatureKey =
  'principals' | 'invoices' | 'bidding' | 'financing' | 'accounts' | 'transactions';

/** Copy shown in the "Available after verification" dialog for each locked feature. */
export const LOCKED_FEATURES: Record<LockedFeatureKey, string> = {
  principals: 'Add the companies you trade with and invite principals to verify.',
  invoices: 'Submit invoices for principal confirmation and financing.',
  bidding: 'See bids and choose the financier who funds your invoice.',
  financing: 'Track funded invoices, repayments and maturities.',
  accounts: 'See your accounts and withdraw funds to your bank.',
  transactions: 'Review every payment in and out of your accounts.',
};

/** Page titles for the header, keyed by first path segment after /vendors. */
export const VENDOR_ROUTE_TITLES: Record<string, string> = {
  profile: 'Profile',
  principals: 'Principals',
  kyc: 'KYC',
  invoices: 'Invoices',
  bidding: 'Bidding',
  financing: 'Financing',
  accounts: 'Accounts & Wallet',
  transactions: 'Transactions',
  documents: 'Documents',
  notifications: 'Notifications',
  support: 'Support',
  settings: 'Settings',
};

export function isNavActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
