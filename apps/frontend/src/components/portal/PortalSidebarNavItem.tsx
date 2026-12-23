"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";

export interface PortalSidebarNavItemProps {
  href: string;
  label: string;
  icon: React.ReactNode;
  isActive: boolean;
  /** Greyed out until the account is approved; click opens `onLockedClick`. */
  isLocked?: boolean;
  isPrimary?: boolean;
  badgeCount?: number;
  onClick?: (e?: React.MouseEvent) => void;
  onLockedClick?: () => void;
}

const ROW =
  "flex h-[38px] w-full items-center justify-between rounded-[10px] pr-3 pl-3 text-[15px] leading-none font-medium transition-colors max-lg:min-h-11";

export function PortalSidebarNavItem({
  href,
  label,
  icon,
  isActive,
  isLocked = false,
  badgeCount = 0,
  onClick,
  onLockedClick,
}: PortalSidebarNavItemProps) {
  const content = (
    <>
      <span className="flex items-center gap-3">
        {icon}
        <span>{label}</span>
      </span>
      {badgeCount > 0 && (
        <span className="flex h-4 min-w-[19px] items-center justify-center rounded-full bg-[#E0394F] px-1 text-[10px] leading-none font-bold text-white">
          {badgeCount}
        </span>
      )}
    </>
  );

  if (isLocked) {
    return (
      <button
        type="button"
        onClick={onLockedClick}
        aria-label={`${label} (available after verification)`}
        className={cn(ROW, "cursor-pointer text-left text-white/[0.13] hover:bg-white/5")}
      >
        {content}
      </button>
    );
  }

  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        ROW,
        isActive
          ? "bg-[linear-gradient(90deg,#083A77_0%,#0B4B79_100%)] text-white"
          : "text-white/90 hover:bg-white/10 hover:text-white",
      )}
    >
      {content}
    </Link>
  );
}

export const VendorSidebarNavItem = PortalSidebarNavItem;
export type VendorSidebarNavItemProps = PortalSidebarNavItemProps;
