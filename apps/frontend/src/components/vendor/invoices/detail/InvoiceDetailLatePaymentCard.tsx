"use client";

import React from "react";
import Link from "next/link";
import type { LatePaymentSummary } from "@/lib/vendor-portal/types";

export interface InvoiceDetailLatePaymentCardProps {
  latePayment: LatePaymentSummary;
}

export function InvoiceDetailLatePaymentCard({
  latePayment,
}: InvoiceDetailLatePaymentCardProps) {
  const dayWord = latePayment.daysLate === 1 ? "day" : "days";
  const headline =
    latePayment.inGracePeriod && latePayment.accruedPenaltyNaira === 0
      ? `${latePayment.daysLate} ${dayWord} late · In grace period`
      : `${latePayment.daysLate} ${dayWord} late · ₦${latePayment.accruedPenaltyNaira.toLocaleString("en-NG")} accrued`;

  return (
    <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4 font-jakarta">
      <h3 className="text-sm font-bold text-[#0B1526] dark:text-white">
        Late payment
      </h3>

      <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-bold text-[#0B1526] dark:text-white font-mono">
            {headline}
          </p>
          <p className="text-xs text-[#EF4444] dark:text-red-400">
            After a {latePayment.graceWorkingDays} working day grace period: a
            one-off 0.5% default fee plus a daily accrual. You get a notice
            every day until it is settled.
          </p>
        </div>

        <Link
          href="/vendors/transactions?tab=collections"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-portal-navy text-white text-xs font-semibold shadow-btn-glow hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 self-start sm:self-center"
        >
          Go to collections
        </Link>
      </div>
    </div>
  );
}

export default InvoiceDetailLatePaymentCard;
