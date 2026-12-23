'use client';

import React from 'react';
import { cn } from '@/lib/cn';

export interface UnlockItem {
  id: string;
  title: string;
  description: string;
}

const defaultUnlockItems: UnlockItem[] = [
  {
    id: 'principals',
    title: 'Principals',
    description: 'Add the companies you trade with and invite principals to verify.',
  },
  {
    id: 'invoices',
    title: 'Invoices',
    description: 'Submit invoices for principal confirmation and financing.',
  },
  {
    id: 'bidding',
    title: 'Bidding',
    description: 'See bids and choose the financier who funds your invoice.',
  },
  {
    id: 'accounts_wallet',
    title: 'Accounts & Wallet',
    description: 'See your accounts and withdraw funds to your bank.',
  },
];

function LockGlyph() {
  return (
    <svg
      width="11"
      height="12"
      viewBox="0 0 11 12"
      fill="none"
      aria-hidden
      className="mt-[3px] shrink-0 text-[#D3D8DE]"
    >
      <rect
        x="0.75"
        y="4.75"
        width="9.5"
        height="6.5"
        rx="1.75"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path d="M2.75 4.5V3.5a2.75 2.75 0 0 1 5.5 0v1" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

export function UnlocksAfterApprovalCard({
  items = defaultUnlockItems,
  onItemClick,
  className = '',
}: {
  items?: UnlockItem[];
  onItemClick?: (item: UnlockItem) => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex w-full flex-col overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgba(13,34,66,0.04)] ring-1 ring-[#E6EAF2] dark:bg-slate-900 dark:ring-slate-800',
        className,
      )}
    >
      <div className="flex h-[48.8px] shrink-0 items-center px-[17.6px]">
        <h3 className="font-grotesk text-[14.5px] leading-5 font-semibold text-[#0B1526] dark:text-white">
          Unlocks after approval
        </h3>
      </div>

      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onItemClick?.(item)}
          className="flex flex-1 cursor-pointer items-start gap-[8px] border-t border-[#EEF0F4] px-[19px] py-[11px] text-left transition-colors hover:bg-[#F8FAFD] dark:border-slate-800 dark:hover:bg-slate-800/40"
        >
          <LockGlyph />
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] leading-4 font-normal text-[#34383B] dark:text-slate-200">
              {item.title}
            </span>
            <span className="mt-[2px] block text-[11px] leading-[14.5px] text-[#9CA1A7] dark:text-slate-400">
              {item.description}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}
