"use client";

import React from "react";
import Link from "next/link";
import { LockNavIcon } from "./PortalSidebarIcons";

export interface PortalSidebarNavItemProps {
  href: string;
  label: string;
  icon: React.ReactNode;
  isActive: boolean;
  isLocked?: boolean;
  isPrimary?: boolean;
  badgeCount?: number;
  onClick?: (e?: React.MouseEvent) => void;
}

export function PortalSidebarNavItem({
  href,
  label,
  icon,
  isActive,
  isLocked = false,
  isPrimary = false,
  badgeCount = 0,
  onClick,
}: PortalSidebarNavItemProps) {
  const paddingClass = isPrimary
    ? "px-3.5 py-2.5 font-semibold max-lg:min-h-11"
    : "px-3.5 py-2 font-medium max-lg:min-h-11";

  if (isLocked) {
    return (
      <div
        className={`flex items-center justify-between ${paddingClass} rounded-xl text-xs text-white/40 cursor-not-allowed select-none`}
      >
        <div className="flex items-center gap-3">
          {icon}
          <span>{label}</span>
        </div>
        <LockNavIcon />
      </div>
    );
  }

  return (
    <Link
      href={href}
      onClick={onClick}
      className={`flex items-center justify-between ${paddingClass} rounded-xl text-xs transition-colors ${
        isActive
          ? "bg-white/10 text-white font-semibold shadow-[inset_3px_0_0_#00BE9B]"
          : "text-white/80 hover:bg-white/10 hover:text-white"
      }`}
    >
      <div className="flex items-center gap-3">
        {icon}
        <span>{label}</span>
      </div>
      {badgeCount > 0 && (
        <span className="w-4 h-4 rounded-full bg-[#E0394F] text-[10px] font-bold text-white flex items-center justify-center">
          {badgeCount}
        </span>
      )}
    </Link>
  );
}

export const VendorSidebarNavItem = PortalSidebarNavItem;
export type VendorSidebarNavItemProps = PortalSidebarNavItemProps;
