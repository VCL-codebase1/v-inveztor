"use client";

import React from "react";
import Link from "next/link";
import type { InvoiceItem } from "@/lib/vendor-portal/types";

interface RequiredActionsCardProps {
  invoices: InvoiceItem[];
}

interface ActionItem {
  id: string;
  title: string;
  subtitle: string;
  dotColor: string;
  invoiceId: string;
}

export function RequiredActionsCard({ invoices }: RequiredActionsCardProps) {
  // Derive action items dynamically from invoices
  const actions: ActionItem[] = React.useMemo(() => {
    const items: ActionItem[] = [];

    for (const inv of invoices) {
      if (inv.status === "rejected_by_principal") {
        items.push({
          id: `rej-${inv.id}`,
          invoiceId: inv.id,
          title: `${inv.invoiceNumber} marked NQFT`,
          subtitle: inv.rejectionReason || "Principal rejected confirmation",
          dotColor: "bg-rose-500",
        });
      } else if (
        inv.status === "pending_principal_confirmation" &&
        inv.remindersSentCount &&
        inv.remindersSentCount > 2
      ) {
        items.push({
          id: `clar-${inv.id}`,
          invoiceId: inv.id,
          title: `${inv.invoiceNumber} needs documents`,
          subtitle: "Principal requested clarification",
          dotColor: "bg-amber-500",
        });
      }
    }

    return items;
  }, [invoices]);

  return (
    <div className="w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs">
      <h3 className="text-sm sm:text-base font-bold text-[#0B1526] dark:text-white pb-3">
        Required actions
      </h3>

      {actions.length === 0 ? (
        <div className="py-6 flex flex-col items-center justify-center text-center">
          <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400">
            No required actions yet
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {actions.map((item) => (
            <Link
              key={item.id}
              href={`/vendors/invoices/${item.invoiceId}`}
              className="py-3 flex items-start gap-2.5 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors first:pt-1 last:pb-1 block rounded-lg px-1.5"
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 mt-1.5 ${item.dotColor}`}
              />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-[#0B1526] dark:text-white truncate">
                  {item.title}
                </p>
                <p className="text-[11px] sm:text-xs text-[#64748B] dark:text-slate-400">
                  {item.subtitle}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default RequiredActionsCard;

