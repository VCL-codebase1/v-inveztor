"use client";

import { useState } from "react";
import { LogoutNavIcon } from "./PortalSidebarIcons";
import { ConfirmDialog } from "./ui/Modal";

export interface PortalSidebarFooterProps {
  initials?: string;
  name?: string;
  roleLabel?: string;
  isLoading?: boolean;
  onLogout: () => void;
}

export function PortalSidebarFooter({
  initials = "V",
  name = "",
  roleLabel = "Vendor",
  isLoading = false,
  onLogout,
}: PortalSidebarFooterProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <div className="p-4 pt-2">
      <div className="flex items-center justify-between gap-2.5 rounded-2xl bg-[#E1F5EA] p-2.5 shadow-xs dark:bg-slate-800/90">
        <div className="flex min-w-0 items-center gap-2.5">
          {isLoading ? (
            <div className="h-9 w-9 shrink-0 animate-pulse rounded-full bg-slate-300/80 dark:bg-slate-700" />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-[#0B1526] shadow-xs dark:bg-slate-700 dark:text-white">
              {initials}
            </div>
          )}
          <div className="min-w-0 flex-1">
            {isLoading ? (
              <div className="space-y-1.5">
                <div className="h-3.5 w-28 animate-pulse rounded bg-slate-300/90 dark:bg-slate-700" />
                <div className="h-3 w-20 animate-pulse rounded bg-slate-300/70 dark:bg-slate-700/70" />
              </div>
            ) : (
              <>
                <p className="truncate text-xs font-bold text-[#0B1526] dark:text-white">
                  {name || roleLabel}
                </p>
                <p className="text-[11px] font-medium text-[#475569] dark:text-slate-400">
                  {roleLabel}
                </p>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          title="Log out"
          aria-label="Log out"
          onClick={() => setConfirmOpen(true)}
          className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[#475569] transition-colors hover:bg-white/80 hover:text-red-600 dark:text-slate-400 dark:hover:bg-slate-700/80 dark:hover:text-red-400"
        >
          <LogoutNavIcon />
        </button>
      </div>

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
