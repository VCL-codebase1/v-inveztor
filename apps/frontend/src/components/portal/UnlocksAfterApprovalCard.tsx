"use client";

import React from "react";

export interface UnlockItem {
  id: string;
  title: string;
  description: string;
}

const defaultUnlockItems: UnlockItem[] = [
  {
    id: "principals",
    title: "Principals",
    description: "Add the companies you trade with and invite principals to verify.",
  },
  {
    id: "invoices",
    title: "Invoices",
    description: "Submit invoices for principal confirmation and financing.",
  },
  {
    id: "bidding",
    title: "Bidding",
    description: "See bids and choose the financier who funds your invoice.",
  },
  {
    id: "accounts_wallet",
    title: "Accounts & Wallet",
    description: "See your accounts and withdraw funds to your bank.",
  },
];

export function UnlocksAfterApprovalCard({
  items = defaultUnlockItems,
  className = "",
}: {
  items?: UnlockItem[];
  className?: string;
}) {
  return (
    <div
      className={`w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between ${className}`}
    >
      <div className="flex items-center justify-between py-3.5 px-5 sm:px-7 border-b border-[#E2E8F2] dark:border-slate-800 min-h-8.75">
        <h3 className="text-[14px] sm:text-[15px] font-bold text-[#0B1526] dark:text-white font-jakarta">
          Unlocks after approval
        </h3>
      </div>

      <div className="flex-1 flex flex-col justify-between">
        {items.map((item) => (
          <div
            key={item.id}
            className="py-3.5 px-5 sm:px-7 flex items-center gap-2.5 opacity-75 border-b border-[#E2E8F2] dark:border-slate-800"
          >
            <div className="w-4 h-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-center shrink-0 text-slate-400 mt-0.5">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </div>
            <div className="min-w-0 flex-1 font-jakarta font-normal">
              <p className="text-xs sm:text-sm text-[#0B1526] dark:text-slate-200">
                {item.title}
              </p>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5 leading-relaxed">
                {item.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
