"use client";

import React from "react";
import { InvoiceIcon } from "./InvoiceIcon";

interface InvoicesEmptyStateProps {
  hasPrincipals: boolean;
  isVerified?: boolean;
  onSubmitInvoice?: () => void;
  onAddPrincipalFirst?: () => void;
}

export function InvoicesEmptyState({
  hasPrincipals,
  // isVerified = true,
  onSubmitInvoice,
  onAddPrincipalFirst,
}: InvoicesEmptyStateProps) {
  return (
    <div className="w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs p-8 sm:p-14 md:p-20 flex flex-col items-center justify-center text-center min-h-115 select-none transition-all">
      {/* Icon Container with User-Specified Background and SVG */}
      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#0D22421F] dark:bg-[#0D2242]/50 flex items-center justify-center mb-5 shadow-2xs">
        <InvoiceIcon width={40} height={40} stroke="#0D2242" strokeWidth={2} />
      </div>

      {/* Heading */}
      <h3 className="text-base sm:text-lg font-bold font-jakarta text-[#0B1526] dark:text-white mb-2">
        No invoices yet
      </h3>

      {/* Description */}
      <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 max-w-md leading-relaxed">
        Invoices you submit show here, with their class, status and where they
        are between confirmation and settlement.
      </p>

      {/* Action Button & Conditional Helper Note */}
      {hasPrincipals ? (
        <button
          type="button"
          onClick={onSubmitInvoice}
          className="px-6 py-2.5 sm:px-7 sm:py-3 rounded-xl bg-portal-navy text-white text-xs sm:text-sm font-semibold shadow-btn-glow cursor-pointer transition-all active:scale-[0.98] mt-6"
        >
          + Submit invoice
        </button>
      ) : (
        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={onAddPrincipalFirst}
            className="px-6 py-2.5 sm:px-7 sm:py-3 rounded-xl bg-portal-navy text-white text-xs sm:text-sm font-semibold shadow-btn-glow cursor-pointer transition-all active:scale-[0.98] mt-6"
          >
            + Add a principal first
          </button>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-4 font-normal">
            You need an approved principal before you can submit an invoice.
          </p>
        </div>
      )}
    </div>
  );
}

export default InvoicesEmptyState;
