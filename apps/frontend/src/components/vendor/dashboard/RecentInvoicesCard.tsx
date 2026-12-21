"use client";

import React from "react";

export function RecentInvoicesCard() {
  return (
    <div className="w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-7 shadow-xs">
      <h3 className="text-sm font-bold text-[#0B1526] dark:text-white pb-3.5 border-b border-slate-100 dark:border-slate-800">
        Recent invoices
      </h3>

      <div className="py-14 sm:py-16 flex flex-col items-center justify-center text-center px-4">
        {/* Soft blue circular icon */}
        <div className="w-16 h-16 rounded-full bg-[#C9D5EA]/60 dark:bg-[#0D2242]/40 flex items-center justify-center text-[#0D2242] dark:text-[#4DB69D] mb-4 transition-transform hover:scale-105 duration-200">
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
            <polyline points="10 9 9 9 8 9" />
          </svg>
        </div>

        <h4 className="text-sm sm:text-base font-bold text-[#0B1526] dark:text-white mb-1.5">
          No invoices yet
        </h4>

        <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 max-w-md leading-relaxed">
          Your submitted invoices and their confirmation, auction and funding
          status will appear here.
        </p>
      </div>
    </div>
  );
}

export default RecentInvoicesCard;
