'use client';

import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { PortalBrand } from '@/components/portal/PortalBrand';
import { PortalSidebarFooter } from '@/components/portal/PortalSidebarFooter';
import { PortalSidebarNavItem } from '@/components/portal/PortalSidebarNavItem';
import {
  AccountsNavIcon,
  BiddingNavIcon,
  DashboardNavIcon,
  DocumentsNavIcon,
  FinancingNavIcon,
  InvoicesNavIcon,
  KycNavIcon,
  NotificationsNavIcon,
  PrincipalsNavIcon,
  ProfileNavIcon,
  SettingsNavIcon,
  SupportNavIcon,
  TransactionsNavIcon,
} from '@/components/portal/PortalSidebarIcons';
import { useVendorUi } from '@/components/vendor/VendorUi';
import { cn } from '@/lib/cn';
import { toast } from '@/lib/portal/toast';
import {
  isNavActive,
  UNLOCK_ALL_NAV_FOR_UI_REVIEW,
  VENDOR_NAV,
  type LockedFeatureKey,
  type VendorNavItem,
} from '@/lib/vendor-portal/nav';

const ICONS: Record<VendorNavItem['icon'], ReactNode> = {
  dashboard: <DashboardNavIcon />,
  profile: <ProfileNavIcon />,
  principals: <PrincipalsNavIcon />,
  kyc: <KycNavIcon />,
  invoices: <InvoicesNavIcon />,
  bidding: <BiddingNavIcon />,
  financing: <FinancingNavIcon />,
  accounts: <AccountsNavIcon />,
  transactions: <TransactionsNavIcon />,
  documents: <DocumentsNavIcon />,
  notifications: <NotificationsNavIcon />,
  support: <SupportNavIcon />,
  settings: <SettingsNavIcon />,
};

interface VendorSidebarProps {
  vendorName: string;
  vendorInitials: string;
  isVerified: boolean;
  unreadCount?: number;
  onClose?: () => void;
}

export function VendorSidebar({
  vendorName,
  vendorInitials,
  isVerified,
  unreadCount = 0,
  onClose,
}: VendorSidebarProps) {
  const pathname = usePathname() ?? '';
  const router = useRouter();
  const { openLocked } = useVendorUi();
  const navUnlocked = isVerified || UNLOCK_ALL_NAV_FOR_UI_REVIEW;

  const handleLogout = () => {
    toast.success('Logged out successfully');
    router.replace('/login');
  };

  return (
    <aside className="custom-scrollbar flex h-full w-full shrink-0 flex-col justify-between overflow-y-auto bg-portal-navy text-white select-none lg:w-64">
      <div className="flex flex-col gap-[6.7px] px-[15px] pt-6">
        <div className="flex items-center justify-between">
          <PortalBrand />
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-white/80 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
              aria-label="Close menu"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>

        {VENDOR_NAV.map((group, gi) => (
          <nav
            key={group.label ?? `group-${gi}`}
            aria-label={group.label ?? 'Primary'}
            className="flex flex-col gap-[6.7px]"
          >
            {group.label && (
              <p
                className={cn(
                  'pt-[11px] pb-[3px] pl-3 text-[11px] leading-4 font-medium tracking-[0.05em] uppercase',
                  navUnlocked ? 'text-white/60' : 'text-white/[0.11]',
                )}
              >
                {group.label}
              </p>
            )}
            {group.items.map((item) => {
              const locked = Boolean(item.lockedUntilVerified) && !navUnlocked;
              return (
                <PortalSidebarNavItem
                  key={item.href}
                  href={item.href}
                  label={item.label}
                  icon={ICONS[item.icon]}
                  isActive={isNavActive(pathname, item.href)}
                  isPrimary={item.primary}
                  isLocked={locked}
                  badgeCount={item.icon === 'notifications' ? unreadCount : 0}
                  onClick={onClose}
                  onLockedClick={() => {
                    onClose?.();
                    openLocked(item.icon as LockedFeatureKey);
                  }}
                />
              );
            })}
          </nav>
        ))}
      </div>

      <PortalSidebarFooter
        initials={vendorInitials}
        name={vendorName}
        roleLabel="Vendor"
        profileHref="/vendors/profile"
        onNavigate={onClose}
        onLogout={handleLogout}
      />
    </aside>
  );
}
