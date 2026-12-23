"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LogoutNavIcon, ProfileNavIcon } from "./PortalSidebarIcons";
import { ConfirmDialog } from "./ui/Modal";

export interface PortalSidebarFooterProps {
  initials?: string;
  name?: string;
  roleLabel?: string;
  isLoading?: boolean;
  profileHref?: string;
  onLogout: () => void;
  onNavigate?: () => void;
}

/** Account card pinned to the bottom of the sidebar; opens a small account menu. */
export function PortalSidebarFooter({
  initials = "V",
  name = "",
  roleLabel = "Vendor",
  isLoading = false,
  profileHref,
  onLogout,
  onNavigate,
}: PortalSidebarFooterProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [menuOpen]);

  return (
    <div ref={ref} className="relative px-[15px] pb-9">
      {menuOpen && (
        <div className="animate-portal-pop absolute right-[15px] bottom-[calc(100%-28px)] left-[15px] z-10 overflow-hidden rounded-xl bg-white p-1.5 text-[#0B1526] shadow-[0_12px_30px_-8px_rgba(0,0,0,0.45)]">
          {profileHref && (
            <Link
              href={profileHref}
              onClick={() => {
                setMenuOpen(false);
                onNavigate?.();
              }}
              className="flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-semibold hover:bg-[#EEF2F9]"
            >
              <ProfileNavIcon />
              Profile
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setConfirmOpen(true);
            }}
            className="flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] font-semibold text-[#DC2626] hover:bg-red-50"
          >
            <LogoutNavIcon />
            Log out
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => setMenuOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        className="flex h-[62px] w-full cursor-pointer items-center gap-3 rounded-[14px] bg-[#E1F5EA] px-[14px] text-left dark:bg-slate-800/90"
      >
        {isLoading ? (
          <div className="h-[34px] w-[34px] shrink-0 animate-pulse rounded-full bg-slate-300/80 dark:bg-slate-700" />
        ) : (
          <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-white text-[12px] leading-none font-bold text-[#0B1526] dark:bg-slate-700 dark:text-white">
            {initials}
          </span>
        )}
        <span className="min-w-0 flex-1">
          {isLoading ? (
            <span className="block space-y-1.5">
              <span className="block h-3.5 w-28 animate-pulse rounded bg-slate-300/90 dark:bg-slate-700" />
              <span className="block h-3 w-20 animate-pulse rounded bg-slate-300/70 dark:bg-slate-700/70" />
            </span>
          ) : (
            <>
              <span className="block truncate text-[13.5px] leading-[18px] font-bold text-[#0B1526] dark:text-white">
                {name || roleLabel}
              </span>
              <span className="block text-[12px] leading-4 font-medium text-[#475569] dark:text-slate-400">
                {roleLabel}
              </span>
            </>
          )}
        </span>
      </button>

      <ConfirmDialog
        open={confirmOpen}
        title="Log out?"
        description="Are you sure you want to end your session?"
        okText="Log out"
        danger
        onConfirm={onLogout}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  );
}
