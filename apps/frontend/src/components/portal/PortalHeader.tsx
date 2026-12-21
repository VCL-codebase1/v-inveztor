"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ThemeToggle } from "./ThemeToggle";

interface PortalHeaderProps {
  title: string;
  subtitle?: string | null;
  notificationsHref?: string;
  unreadCount?: number;
  actionButton?: ReactNode;
}

export function BellIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

/** Sticky page header used by every portal page (title, date, bell, CTA). */
export function PortalHeader({
  title,
  subtitle,
  notificationsHref,
  unreadCount = 0,
  actionButton,
}: PortalHeaderProps) {
  return (
    <header className="sticky top-0 z-30 w-full border-b border-slate-200/70 bg-white/85 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] backdrop-blur-md transition-colors duration-200 dark:border-slate-800/80 dark:bg-slate-900/85 dark:shadow-[0_4px_20px_-4px_rgba(0,0,0,0.3)]">
      <div className="mx-auto flex w-full max-w-[90rem] flex-col items-stretch justify-between gap-3 px-3.5 pt-4 pb-3.5 sm:flex-row sm:items-center sm:gap-4 sm:px-8 sm:pt-5 2xl:px-12">
        <div className="min-w-0">
          <h1 className="font-jakarta flex items-center gap-2 text-xl leading-7 font-bold tracking-wider text-[#0B1526] sm:text-2xl sm:leading-8 dark:text-white">
            <span className="truncate">{title}</span>
          </h1>
          {subtitle ? (
            <p className="mt-0.5 min-h-4 text-xs text-[#64748B] dark:text-slate-400">
              {subtitle}
            </p>
          ) : null}
        </div>

        <div className="flex w-full items-center justify-between gap-2 pt-1 sm:w-auto sm:justify-end sm:gap-2.5 sm:pt-0">
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {notificationsHref ? (
              <Link
                href={notificationsHref}
                aria-label="Notifications"
                className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-2xs transition-colors hover:bg-slate-50 sm:h-9 sm:w-9 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <BellIcon />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E0394F] px-1 text-[10px] font-bold text-white shadow-xs">
                    {unreadCount}
                  </span>
                )}
              </Link>
            ) : null}
          </div>
          {actionButton}
        </div>
      </div>
    </header>
  );
}
