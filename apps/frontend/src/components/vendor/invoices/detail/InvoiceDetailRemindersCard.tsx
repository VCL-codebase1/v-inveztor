"use client";

import React from "react";
import type { InvoiceItem } from "@/lib/vendor-portal/types";

interface InvoiceDetailRemindersCardProps {
  invoice: InvoiceItem | null;
  invoiceAmount: number;
  vendorName: string;
  isPendingConfirmation: boolean;
  reminding: boolean;
  onSendReminder: () => void;
}

export function InvoiceDetailRemindersCard({
  invoice,
  invoiceAmount,
  vendorName,
  isPendingConfirmation,
  reminding,
  onSendReminder,
}: InvoiceDetailRemindersCardProps) {
  return (
    <div
      className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900
        border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4"
    >
      <h3 className="text-sm font-bold text-slate-900 dark:text-white font-mono">
        Confirmation reminders
      </h3>
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h4 className="text-xs font-semibold text-slate-900 dark:text-white font-mono">
            Automatic reminders to the principal
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Sent to their dedicated confirmation email: Day 1 ✓ · Day 3 ✓ · the
            next one is scheduled automatically
          </p>
        </div>
        <button
          type="button"
          disabled={reminding || !isPendingConfirmation}
          onClick={onSendReminder}
          className="px-4 py-2 rounded-lg bg-portal-navy
            disabled:opacity-50 text-white text-xs font-medium cursor-pointer transition-colors"
        >
          {reminding ? "Sending..." : "Send reminder now"}
        </button>
      </div>

      {/* Subcard: What the principal receives */}
      <div
        className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-800/40
          border border-slate-100 dark:border-slate-800 text-xs space-y-1"
      >
        <span className="font-semibold text-slate-800 dark:text-slate-200 block text-xs font-mono">
          What the principal receives
        </span>
        <p className="text-slate-500 dark:text-slate-400 text-xs">
          Subject: Action needed: confirm {invoice?.invoiceNumber || "—"}
        </p>
        <p className="text-slate-500 dark:text-slate-400 text-xs">
          PO No: {invoice?.poNumber || "—"} · Invoice No:{" "}
          {invoice?.invoiceNumber || "—"} · Amount: ₦
          {invoiceAmount.toLocaleString()}
        </p>
        <p className="text-slate-500 dark:text-slate-400 text-xs">
          Vendor: {invoice?.vendorName || vendorName || "—"} · Payment terms:{" "}
          {invoice?.paymentTerms || "—"}
        </p>
      </div>
    </div>
  );
}
