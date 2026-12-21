"use client";

import React from "react";
import Link from "next/link";
import type { InvoiceItem } from "@/lib/vendor-portal/types";
import { formatNaira } from "./types";

interface UpcomingMaturitiesCardProps {
  invoices: InvoiceItem[];
}

function formatMaturityDate(dateStr?: string): string {
  if (!dateStr) return "N/A";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return dateStr;
  }
}

export function UpcomingMaturitiesCard({
  invoices,
}: UpcomingMaturitiesCardProps) {
  // Maturing invoices: funded or active invoices that have a due date
  const maturities = React.useMemo(() => {
    return invoices
      .filter((inv) =>
        ["funded", "active", "settled", "approved_by_principal"].includes(
          inv.status,
        ),
      )
      .slice(0, 3);
  }, [invoices]);

  return (
    <div className="w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs">
      <h3 className="text-sm sm:text-base font-bold text-[#0B1526] dark:text-white pb-3">
        Upcoming maturities
      </h3>

      {maturities.length === 0 ? (
        <div className="py-6 flex flex-col items-center justify-center text-center">
          <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400">
            No upcoming maturities yet
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {maturities.map((inv) => {
            const amount = parseFloat(inv.amountInNaira || "0") || 0;
            return (
              <Link
                key={inv.id}
                href={`/vendors/invoices/${inv.id}`}
                className="py-3 flex flex-col hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors first:pt-1 last:pb-1 rounded-lg px-1.5"
              >
                <p className="text-xs sm:text-sm font-bold font-mono text-[#0B1526] dark:text-white truncate">
                  {inv.invoiceNumber} · {formatNaira(amount)}
                </p>
                <p className="text-[11px] sm:text-xs text-[#64748B] dark:text-slate-400">
                  Matures {formatMaturityDate(inv.dueDate)}
                </p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default UpcomingMaturitiesCard;

