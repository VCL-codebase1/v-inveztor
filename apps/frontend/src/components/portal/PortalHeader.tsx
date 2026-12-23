'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';

interface PortalHeaderProps {
  title: string;
  subtitle?: string | null;
  notificationsHref?: string;
  unreadCount?: number;
  actionButton?: ReactNode;
}

export function BellIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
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
    <header className="sticky top-0 z-30 w-full bg-white shadow-[0_8px_16px_-10px_rgba(13,34,66,0.14)] transition-colors duration-200 dark:bg-slate-900">
      <div className="mx-auto flex w-full max-w-[90rem] flex-col items-stretch justify-between gap-3 px-3.5 py-3.5 sm:flex-row sm:items-end sm:gap-4 sm:px-8 sm:py-0 lg:h-20 lg:pr-12 lg:pl-11 2xl:px-12">
        <div className="min-w-0 sm:pb-0.5">
          <h1 className="font-grotesk flex items-center gap-2 text-xl leading-7 font-semibold tracking-[-0.02em] text-[#0B1526] sm:text-[28px] sm:leading-[28px] dark:text-white">
            <span className="truncate">{title}</span>
          </h1>
          <p className="font-grotesk min-h-4 text-xs leading-4 text-[#2B3445] sm:mt-0 dark:text-slate-400">
            {subtitle || '\u00a0'}
          </p>
        </div>

        <div className="flex w-full items-center justify-end gap-3 sm:mb-[10px] sm:w-auto">
          {notificationsHref ? (
            <Link
              href={notificationsHref}
              aria-label="Notifications"
              className="relative flex h-[43px] w-[43px] shrink-0 cursor-pointer items-center justify-center rounded-[14px] border border-[#E7EBF3] bg-white text-[#1F2A3D] shadow-[0_1px_2px_rgba(13,34,66,0.05)] transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <BellIcon size={14} />
              {unreadCount > 0 && (
                <span className="absolute top-[calc(50%-10.5px)] left-[calc(50%-2.7px)] flex h-[13px] min-w-[13px] items-center justify-center rounded-full bg-[#E0394F] px-[2px] text-[7.5px] leading-none font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>
          ) : null}
          {actionButton}
        </div>
      </div>
    </header>
  );
}
