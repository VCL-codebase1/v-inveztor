'use client';

import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { PortalBrand } from '@/components/portal/PortalBrand';
import { PortalSidebarFooter } from '@/components/portal/PortalSidebarFooter';
import { PortalSidebarNavItem } from '@/components/portal/PortalSidebarNavItem';
import {
  DashboardNavIcon,
  DocumentsNavIcon,
  InvoicesNavIcon,
  KycNavIcon,
  NotificationsNavIcon,
  PrincipalsNavIcon,
  ProfileNavIcon,
  SettingsNavIcon,
  SupportNavIcon,
  TransactionsNavIcon,
} from '@/components/portal/PortalSidebarIcons';
import { toast } from '@/lib/portal/toast';
import {
  isPrincipalNavActive,
  PRINCIPAL_NAV,
  type PrincipalNavItem,
} from '@/lib/principal-portal/nav';

function ObligationsNavIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  );
}

const ICONS: Record<PrincipalNavItem['icon'], ReactNode> = {
  dashboard: <DashboardNavIcon />,
  profile: <ProfileNavIcon />,
  kyc: <KycNavIcon />,
  'to-confirm': <InvoicesNavIcon />,
  history: <TransactionsNavIcon />,
  vendors: <PrincipalsNavIcon />,
  obligations: <ObligationsNavIcon />,
  documents: <DocumentsNavIcon />,
  notifications: <NotificationsNavIcon />,
  support: <SupportNavIcon />,
  settings: <SettingsNavIcon />,
};

interface PrincipalSidebarProps {
  principalName: string;
  principalInitials: string;
  toConfirmCount: number;
  notificationBadgeCount: number;
  onClose?: () => void;
}

export function PrincipalSidebar({
  principalName,
  principalInitials,
  toConfirmCount,
  notificationBadgeCount,
  onClose,
}: PrincipalSidebarProps) {
  const pathname = usePathname() ?? '';
  const router = useRouter();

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

        {PRINCIPAL_NAV.map((group, gi) => (
          <nav
            key={group.label ?? `group-${gi}`}
            aria-label={group.label ?? 'Primary'}
            className="flex flex-col gap-[6.7px]"
          >
            {group.label && (
              <p className="pt-[11px] pb-[3px] pl-3 text-[11px] leading-4 font-medium tracking-[0.05em] text-white/60 uppercase">
                {group.label}
              </p>
            )}
            {group.items.map((item) => {
              const badgeCount =
                item.badgeKey === 'toConfirm'
                  ? toConfirmCount
                  : item.badgeKey === 'notifications'
                    ? notificationBadgeCount
                    : 0;
              return (
                <PortalSidebarNavItem
                  key={item.href}
                  href={item.href}
                  label={item.label}
                  icon={ICONS[item.icon]}
                  isActive={isPrincipalNavActive(pathname, item.href)}
                  isPrimary={item.primary}
                  badgeCount={badgeCount}
                  onClick={onClose}
                />
              );
            })}
          </nav>
        ))}
      </div>

      <PortalSidebarFooter
        initials={principalInitials}
        name={principalName}
        roleLabel="Principal"
        profileHref="/principals/profile"
        onNavigate={onClose}
        onLogout={handleLogout}
      />
    </aside>
  );
}
