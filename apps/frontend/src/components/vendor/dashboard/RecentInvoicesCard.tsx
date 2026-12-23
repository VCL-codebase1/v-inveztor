"use client";

import React from "react";

export function RecentInvoicesCard() {
  return (
    <section
      aria-label="Recent invoices"
      className="w-full rounded-2xl border border-[#EEF1F7] bg-white pb-[51px] shadow-[0_1px_3px_rgba(13,34,66,0.05)] dark:border-slate-800 dark:bg-slate-900"
    >
      <h3 className="font-grotesk px-6 pt-[14px] text-[14px] leading-5 font-bold text-[#0B1526] dark:text-white">
        Recent invoices
      </h3>

      <div className="mt-[9px] flex flex-col items-center px-6 text-center">
        <div className="flex h-[76px] w-[76px] items-center justify-center rounded-full bg-[#9DBBDD] text-[#0D2242] dark:bg-[#0D2242]/60 dark:text-[#4DB69D]">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
        </div>

        <h4 className="mt-[10px] text-[14px] leading-5 font-bold text-[#0B1526] dark:text-white">
          No invoices yet
        </h4>

        <p className="mt-[1px] max-w-[420px] text-[14.8px] leading-[19px] text-[#6B7280] dark:text-slate-400">
          Your submitted invoices and their confirmation, auction and funding status will appear
          here.
        </p>
      </div>
    </section>
  );
}

export default RecentInvoicesCard;
