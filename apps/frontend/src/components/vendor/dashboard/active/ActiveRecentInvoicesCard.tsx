"use client";

import React from "react";
import Link from "next/link";
import type { InvoiceItem } from "@/lib/vendor-portal/types";
import { formatNaira } from "./types";

interface ActiveRecentInvoicesCardProps {
  invoices: InvoiceItem[];
}

// Generate consistent soft background and text colors for principal avatar
function getPrincipalBadgeStyle(name: string): { bg: string; text: string } {
  const colors = [
    { bg: "bg-amber-100 dark:bg-amber-950/60", text: "text-amber-800 dark:text-amber-300" },
    { bg: "bg-emerald-100 dark:bg-emerald-950/60", text: "text-emerald-800 dark:text-emerald-300" },
    { bg: "bg-teal-100 dark:bg-teal-950/60", text: "text-teal-800 dark:text-teal-300" },
    { bg: "bg-[#EEF2F9] dark:bg-[#0D2242]/60", text: "text-[#0D2242] dark:text-[#4DB69D]" },
    { bg: "bg-[#EEF2F9] dark:bg-[#0D2242]/60", text: "text-[#0D2242] dark:text-[#4DB69D]" },
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % colors.length;
  return colors[index];
}

function getInitials(name: string): string {
  if (!name) return "PR";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function renderStatusBadge(status: InvoiceItem["status"]) {
  switch (status) {
    case "approved_by_principal":
    case "settled":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium text-emerald-600 dark:text-emerald-400">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Approved
        </span>
      );
    case "pending_principal_confirmation":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium text-amber-600 dark:text-amber-400">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          Pending
        </span>
      );
    case "live_auction":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium text-[#0D2242] dark:text-[#4DB69D] bg-[#EEF2F9] dark:bg-[#0D2242]/40">
          <span className="w-1.5 h-1.5 rounded-full bg-[#0D2242]" />
          Live auction
        </span>
      );
    case "rejected_by_principal":
    case "overdue":
    case "withdrawn":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium text-rose-600 dark:text-rose-400">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
          NQFT
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium text-[#0D2242] dark:text-[#4DB69D]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#0D2242]" />
          Active
        </span>
      );
  }
}

export function ActiveRecentInvoicesCard({
  invoices,
}: ActiveRecentInvoicesCardProps) {
  const recentInvoices = invoices.slice(0, 5);

  return (
    <div className="w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs">
      {/* Header */}
      <div className="flex items-center justify-between pb-3">
        <h3 className="text-sm sm:text-base font-bold text-[#0B1526] dark:text-white">
          Recent invoices
        </h3>
        <Link
          href="/vendors/invoices"
          className="text-xs font-semibold text-[#0D2242] hover:underline flex items-center gap-1"
        >
          View all →
        </Link>
      </div>

      {recentInvoices.length === 0 ? (
        <div className="py-8 flex flex-col items-center justify-center text-center">
          <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400">
            No recent invoices yet
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-medium text-[#94A3B8]">
                <th className="py-2.5 font-normal">Invoice</th>
                <th className="py-2.5 font-normal">Principal</th>
                <th className="py-2.5 font-normal">Amount</th>
                <th className="py-2.5 font-normal">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm">
              {recentInvoices.map((inv) => {
                const amount = parseFloat(inv.amountInNaira || "0") || 0;
                const badge = getPrincipalBadgeStyle(inv.principalName || "");
                const initials = getInitials(inv.principalName || "");

                return (
                  <tr key={inv.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 font-mono font-semibold text-[#0B1526] dark:text-white">
                      <Link
                        href={`/vendors/invoices/${inv.id}`}
                        className="hover:text-[#0D2242] transition-colors"
                      >
                        {inv.invoiceNumber}
                      </Link>
                    </td>

                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-6 h-6 rounded-md text-[10px] font-bold flex items-center justify-center shrink-0 ${badge.bg} ${badge.text}`}
                        >
                          {initials}
                        </span>
                        <span className="text-xs text-[#334155] dark:text-slate-300 font-medium truncate max-w-[140px] sm:max-w-[200px]">
                          {inv.principalName || "Unknown"}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 font-mono font-bold text-[#0B1526] dark:text-white">
                      {formatNaira(amount)}
                    </td>

                    <td className="py-3">{renderStatusBadge(inv.status)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default ActiveRecentInvoicesCard;

