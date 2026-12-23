"use client";

import React from "react";
import type { InvoiceItem } from "@/lib/vendor-portal/types";
import { formatDdMmYyyy } from "@/lib/vendor-portal/format";

interface InvoiceDetailHeaderCardsProps {
  invoice: InvoiceItem | null;
  invoiceAmount: number;
  displayStatus?: string;
}

function resolveStatusBadge(status?: string) {
  const s = (status || "").toLowerCase();
  if (s === "approved_by_principal" || s === "approved") {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs
          font-semibold bg-[#DCFCE7] text-[#16A34A] dark:bg-emerald-950/60 dark:text-emerald-400"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
        Approved
      </span>
    );
  }
  if (s === "live_auction" || s === "published") {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs
          font-semibold bg-[#E6ECF5] text-[#0D2242] dark:bg-[#0D2242]/60 dark:text-[#4DB69D]"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#0D2242]" />
        Live auction
      </span>
    );
  }
  if (s === "funded") {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs
          font-semibold bg-[#E3EAF6] text-[#1D4F91] dark:bg-[#0D2242]/60 dark:text-[#4DB69D]"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#1D4F91]" />
        Funded
      </span>
    );
  }
  if (s === "active") {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs
          font-semibold bg-[#E3EAF6] text-[#1D4F91] dark:bg-[#0D2242]/60 dark:text-[#4DB69D]"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#1D4F91]" />
        Active
      </span>
    );
  }
  if (s === "matured") {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs
          font-semibold bg-[#FEF3C7] text-[#B45309] dark:bg-amber-950/60 dark:text-amber-400"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]" />
        Matured
      </span>
    );
  }
  if (s === "overdue" || s === "defaulted") {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs
          font-semibold bg-[#FEE2E2] text-[#DC2626] dark:bg-red-950/60 dark:text-red-400"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]" />
        Overdue
      </span>
    );
  }
  if (s === "settled" || s === "repaid") {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs
          font-semibold bg-[#DCFCE7] text-[#16A34A] dark:bg-emerald-950/60 dark:text-emerald-400"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
        Settled
      </span>
    );
  }
  if (s === "rejected_by_principal" || s === "nqft") {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs
          font-semibold bg-[#FEE2E2] text-[#DC2626] dark:bg-red-950/60 dark:text-red-400"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]" />
        NQFT
      </span>
    );
  }
  if (s === "withdrawn") {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs
          font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
        Withdrawn
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs
        font-semibold bg-[#FEF9C3] text-[#B45309] dark:bg-amber-950/60 dark:text-amber-400"
    >
      <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]" />
      Pending
    </span>
  );
}

export function InvoiceDetailHeaderCards({
  invoice,
  invoiceAmount,
  displayStatus,
}: InvoiceDetailHeaderCardsProps) {
  const dueDateStr = invoice?.dueDate ? formatDdMmYyyy(invoice.dueDate) : "";

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Reference Card */}
      <div
        className="overflow-hidden rounded-2xl bg-white dark:bg-slate-900
          border border-slate-200/80 dark:border-slate-800 shadow-xs"
      >
        <div className="h-1.5 w-full bg-portal-navy" />
        <div className="p-5 sm:p-6">
          <span className="text-xs font-semibold text-slate-400 block mb-1">
            {invoice?.invoiceNumber || "—"}
          </span>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#0B1526] dark:text-white tracking-tight font-mono">
            ₦{invoiceAmount.toLocaleString("en-NG")}
          </div>
          <p className="text-xs text-[#10B981] dark:text-emerald-400 mt-2 font-medium">
            {invoice?.principalName || "Corporate Principal"}
            {dueDateStr && dueDateStr !== "—" ? ` · due ${dueDateStr}` : ""}
          </p>
        </div>
      </div>

      {/* Status Card */}
      <div
        className="overflow-hidden rounded-2xl bg-white dark:bg-slate-900
          border border-slate-200/80 dark:border-slate-800 shadow-xs
          flex flex-col"
      >
        <div className="h-1.5 w-full bg-portal-navy" />
        <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-2">
          <span className="text-xs font-semibold text-slate-400 block">
            Status
          </span>
          <div>{resolveStatusBadge(displayStatus || invoice?.status)}</div>
          <p className="text-xs text-slate-400 dark:text-slate-500">
            Moving through the lifecycle
          </p>
        </div>
      </div>
    </div>
  );
}
