"use client";

import React from "react";

export function InvoicesStatusPill({ status }: { status: string }) {
  const clean = (status || "").toLowerCase();

  if (clean.includes("approved")) {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full
          text-[11px] font-bold bg-[#DCFCE7] dark:bg-emerald-950/60
          text-[#16A34A] dark:text-emerald-400"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
        <span>Approved</span>
      </span>
    );
  }

  if (clean.includes("live") || clean.includes("auction")) {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full
          text-[11px] font-bold bg-[#E6ECF5] dark:bg-[#0D2242]/60
          text-[#0D2242] dark:text-[#4DB69D]"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#0D2242]" />
        <span>Live auction</span>
      </span>
    );
  }

  if (clean.includes("active") || clean.includes("funded")) {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full
          text-[11px] font-bold bg-[#E3EAF6] dark:bg-[#0D2242]/60
          text-[#1D4F91] dark:text-[#4DB69D]"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#1D4F91]" />
        <span>Active</span>
      </span>
    );
  }

  if (clean.includes("nqft") || clean.includes("rejected")) {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full
          text-[11px] font-bold bg-[#FEE2E2] dark:bg-red-950/60
          text-[#DC2626] dark:text-red-400"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]" />
        <span>NQFT</span>
      </span>
    );
  }

  if (clean.includes("overdue")) {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full
          text-[11px] font-bold bg-red-100 dark:bg-red-950/60
          text-red-600 dark:text-red-400"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
        <span>Overdue</span>
      </span>
    );
  }

  if (clean.includes("settled")) {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full
          text-[11px] font-bold bg-slate-100 dark:bg-slate-800
          text-slate-700 dark:text-slate-300"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
        <span>Settled</span>
      </span>
    );
  }

  if (clean.includes("withdrawn")) {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full
          text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
        <span>Withdrawn</span>
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full
        text-[11px] font-bold bg-[#FEF3C7] dark:bg-amber-950/60
        text-[#D97706] dark:text-amber-400"
    >
      <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]" />
      <span>Pending</span>
    </span>
  );
}

