"use client";

import React from "react";
import { useRouter } from "next/navigation";
import type { InvoiceItem } from "@/lib/vendor-portal/types";
import { InvoicesStatusPill } from "./InvoicesStatusPill";
import { TablePagination, usePagination } from "@/components/portal/TablePagination";

interface InvoicesTableProps {
  invoices: InvoiceItem[];
  onNewInvoiceClick: () => void;
}

function resolveClassLabel(invoiceClass: string) {
  const c = (invoiceClass || "").toLowerCase();
  if (c.includes("starter")) return "Starter";
  if (c.includes("standard")) return "Standard";
  if (c.includes("premium")) return "Premium";
  if (c.includes("high")) return "High Ticket";
  return "Standard";
}

export function InvoicesTable({
  invoices,
  onNewInvoiceClick,
}: InvoicesTableProps) {
  const router = useRouter();
  const {
    currentPage,
    setPage,
    pagedItems: pagedInvoices,
    totalItems,
    pageSize,
  } = usePagination(invoices, 10);

  return (
    <div
      className="w-full rounded-2xl bg-white dark:bg-slate-900
        border border-slate-200/80 dark:border-slate-800 shadow-xs
        overflow-hidden font-jakarta select-none"
    >
      {/* Header row inside card */}
      <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <h3 className="text-xs sm:text-sm font-bold text-[#0B1526] dark:text-white">
          {invoices.length} {invoices.length === 1 ? "invoice" : "invoices"}
        </h3>
        <button
          type="button"
          onClick={onNewInvoiceClick}
          className="px-3.5 py-2 rounded-xl
            bg-portal-navy
            text-white text-xs font-bold shadow-xs cursor-pointer
            transition-all active:scale-[0.98]"
        >
          + New invoice
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr
              className="bg-[#F4F6FA] dark:bg-slate-800/50 border-b
                border-slate-100 dark:border-slate-800 text-[#475569]
                dark:text-slate-400 font-medium text-[13px] font-mono"
            >
              <th className="py-2.5 px-5">Invoice</th>
              <th className="py-2.5 px-4">Principal</th>
              <th className="py-2.5 px-4">Class</th>
              <th className="py-2.5 px-4">Amount</th>
              <th className="py-2.5 px-4">Due</th>
              <th className="py-2.5 px-5 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {invoices.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="py-12 text-center text-slate-400 dark:text-slate-500 font-medium"
                >
                  No invoices in this view.
                </td>
              </tr>
            ) : (
              pagedInvoices.map((inv: InvoiceItem) => {
                const initials = inv.principalName
                  .split(/\s+/)
                  .map((w) => w[0] || "")
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();

                const dueDateStr = inv.dueDate
                  ? new Date(inv.dueDate).toLocaleDateString()
                  : "—";

                const amountNairaFormatted = Number(
                  inv.amountInNaira,
                ).toLocaleString();

                return (
                  <tr
                    key={inv.id}
                    onClick={() => router.push(`/vendors/invoices/${inv.id}`)}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                  >
                    {/* Invoice Number */}
                    <td className="py-3.5 px-5 font-bold text-[#0B1526] dark:text-white font-mono">
                      {inv.invoiceNumber}
                    </td>

                    {/* Principal Info */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="w-7 h-7 rounded-lg bg-[#F5E6D3] dark:bg-amber-950/60
                            text-[#0B1526] dark:text-amber-300 font-bold text-[11px]
                            flex items-center justify-center shrink-0"
                        >
                          {initials || "PR"}
                        </div>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {inv.principalName}
                        </span>
                      </div>
                    </td>

                    {/* Class */}
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                        <span>{resolveClassLabel(inv.invoiceClass)}</span>
                      </span>
                    </td>

                    {/* Amount */}
                    <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                      ₦{amountNairaFormatted}
                    </td>

                    {/* Due Date */}
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 font-bold font-mono">
                      {dueDateStr}
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <InvoicesStatusPill status={inv.status} />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <TablePagination
        currentPage={currentPage}
        totalItems={totalItems}
        pageSize={pageSize}
        onPageChange={setPage}
      />
    </div>
  );
}

