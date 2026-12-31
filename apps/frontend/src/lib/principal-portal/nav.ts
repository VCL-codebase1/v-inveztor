export interface PrincipalNavItem {
  href: string;
  label: string;
  icon:
    | 'dashboard'
    | 'profile'
    | 'kyc'
    | 'to-confirm'
    | 'history'
    | 'vendors'
    | 'obligations'
    | 'documents'
    | 'notifications'
    | 'support'
    | 'settings';
  primary?: boolean;
  badgeKey?: 'toConfirm' | 'notifications';
}

export interface PrincipalNavGroup {
  label?: string;
  items: PrincipalNavItem[];
}

export const PRINCIPAL_NAV: PrincipalNavGroup[] = [
  {
    items: [
      { href: '/principals/dashboard', label: 'Dashboard', icon: 'dashboard', primary: true },
      { href: '/principals/profile', label: 'Profile', icon: 'profile', primary: true },
      { href: '/principals/kyc', label: 'KYC', icon: 'kyc', primary: true },
    ],
  },
  {
    label: 'INVOICES',
    items: [
      {
        href: '/principals/to-confirm',
        label: 'To confirm',
        icon: 'to-confirm',
        badgeKey: 'toConfirm',
      },
      { href: '/principals/history', label: 'History', icon: 'history' },
    ],
  },
  {
    label: 'VENDORS AND PAYMENTS',
    items: [
      { href: '/principals/vendors', label: 'Vendors', icon: 'vendors' },
      { href: '/principals/obligations', label: 'Obligations', icon: 'obligations' },
    ],
  },
  {
    label: 'GENERAL',
    items: [
      { href: '/principals/documents', label: 'Documents', icon: 'documents' },
      {
        href: '/principals/notifications',
        label: 'Notifications',
        icon: 'notifications',
        badgeKey: 'notifications',
      },
      { href: '/principals/support', label: 'Support', icon: 'support' },
      { href: '/principals/settings', label: 'Settings', icon: 'settings' },
    ],
  },
];

export const PRINCIPAL_ROUTE_TITLES: Record<string, string> = {
  dashboard: 'Dashboard',
  profile: 'Profile',
  kyc: 'KYC & verification',
  'to-confirm': 'Invoices to confirm',
  history: 'History',
  vendors: 'Vendors',
  obligations: 'Obligations',
  documents: 'Documents',
  notifications: 'Notifications',
  support: 'Support',
  settings: 'Settings',
};

export function isPrincipalNavActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
