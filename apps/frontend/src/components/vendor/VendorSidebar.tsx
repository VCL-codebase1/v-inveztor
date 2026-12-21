"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { PortalBrand } from "@/components/portal/PortalBrand";
import { PortalSidebarFooter } from "@/components/portal/PortalSidebarFooter";
import { PortalSidebarNavItem } from "@/components/portal/PortalSidebarNavItem";
import {
  AccountsNavIcon,
  BiddingNavIcon,
  DashboardNavIcon,
  DocumentsNavIcon,
  FinancingNavIcon,
  InvoicesNavIcon,
  KycNavIcon,
  LogoutNavIcon,
  NotificationsNavIcon,
  PrincipalsNavIcon,
  ProfileNavIcon,
  SettingsNavIcon,
  SupportNavIcon,
  TransactionsNavIcon,
} from "@/components/portal/PortalSidebarIcons";
import { ConfirmDialog } from "@/components/portal/ui/Modal";
import { toast } from "@/lib/portal/toast";
import { isNavActive, VENDOR_NAV, type VendorNavItem } from "@/lib/vendor-portal/nav";

const ICONS: Record<VendorNavItem["icon"], ReactNode> = {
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
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const [logoutOpen, setLogoutOpen] = useState(false);

  const handleLogout = () => {
    toast.success("Logged out successfully");
    router.replace("/login");
  };

  return (
    <aside className="custom-scrollbar flex h-full w-full shrink-0 flex-col justify-between overflow-y-auto bg-portal-navy text-white select-none lg:w-64">
      <div className="flex flex-col space-y-6 p-4 sm:p-5">
        <div className="flex items-center justify-between px-2 pt-1">
          <PortalBrand />
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-white/80 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
              aria-label="Close menu"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>

        {VENDOR_NAV.map((group, gi) => (
          <nav
            key={group.label ?? `group-${gi}`}
            className="space-y-1"
            aria-label={group.label ?? "Primary"}
          >
            {group.label && (
              <p className="px-3.5 text-[10px] font-bold tracking-wider text-white/60 uppercase">
                {group.label}
              </p>
            )}
            <div className={group.label ? "space-y-0.5" : "space-y-1"}>
              {group.items.map((item) => (
                <PortalSidebarNavItem
                  key={item.href}
                  href={item.href}
                  label={item.label}
                  icon={ICONS[item.icon]}
                  isActive={isNavActive(pathname, item.href)}
                  isPrimary={item.primary}
                  isLocked={Boolean(item.lockedUntilVerified) && !isVerified}
                  badgeCount={item.icon === "notifications" ? unreadCount : 0}
                  onClick={onClose}
                />
              ))}
              {group.label === "General" && (
                <button
                  type="button"
                  onClick={() => setLogoutOpen(true)}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2 text-left text-xs font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <LogoutNavIcon />
                  <span>Log out</span>
                </button>
              )}
            </div>
          </nav>
        ))}
      </div>

      <PortalSidebarFooter
        initials={vendorInitials}
        name={vendorName}
        roleLabel="Vendor"
        onLogout={handleLogout}
      />

      <ConfirmDialog
        open={logoutOpen}
        title="Log out?"
        description="Are you sure you want to log out?"
        okText="Log out"
        danger
        onConfirm={handleLogout}
        onClose={() => setLogoutOpen(false)}
      />
    </aside>
  );
}
