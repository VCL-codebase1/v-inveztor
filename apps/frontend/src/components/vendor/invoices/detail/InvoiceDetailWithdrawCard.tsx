"use client";

import React from "react";

interface InvoiceDetailWithdrawCardProps {
  withdrawing: boolean;
  onWithdraw: () => void;
}

export function InvoiceDetailWithdrawCard({
  withdrawing,
  onWithdraw,
}: InvoiceDetailWithdrawCardProps) {
  return (
    <div
      className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900
        border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4"
    >
      <h3 className="text-sm font-bold text-slate-900 dark:text-white font-mono">
        Before it goes live
      </h3>
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h4 className="text-xs font-semibold text-slate-900 dark:text-white font-mono">
            Cancel before it goes live
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            You can withdraw this invoice until the auction goes live. After
            that it is locked.
          </p>
        </div>
        <button
          type="button"
          disabled={withdrawing}
          onClick={onWithdraw}
          className="px-6 py-2 rounded-lg bg-portal-navy
            text-white text-xs font-medium cursor-pointer transition-colors"
        >
          {withdrawing ? "Processing..." : "Withdraw"}
        </button>
      </div>
    </div>
  );
}
