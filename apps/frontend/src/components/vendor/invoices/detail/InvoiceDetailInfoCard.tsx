"use client";

import React from "react";
import type { InvoiceItem } from "@/lib/vendor-portal/types";
import { openDocInNewTab } from "@/lib/portal/documents";

interface InvoiceDetailInfoCardProps {
  invoice: InvoiceItem | null;
  financedRateAmount: number;
}

function formatClassWithRange(cls?: string): string {
  const c = (cls || "").toLowerCase();
  if (c.includes("starter")) return "Starter · Up to ₦2M";
  if (c.includes("standard")) return "Standard · ₦2M to ₦10M";
  if (c.includes("premium")) return "Premium · ₦10M to ₦20M";
  if (c.includes("high")) return "High Ticket · above ₦20M";
  return "Standard · ₦2M to ₦10M";
}

export function InvoiceDetailInfoCard({
  invoice,
  financedRateAmount,
}: InvoiceDetailInfoCardProps) {
  return (
    <div
      className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900
        border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4"
    >
      <h3 className="text-sm font-bold text-slate-900 dark:text-white font-mono">
        Details
      </h3>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 text-xs">
        <div>
          <span className="text-slate-400 block text-xs mb-1">PO number</span>
          <span className="font-bold text-slate-900 dark:text-white font-mono">
            {invoice?.poNumber || "—"}
          </span>
        </div>

        <div>
          <span className="text-slate-400 block text-xs mb-1">
            Payment terms
          </span>
          <span className="font-bold text-slate-900 dark:text-white font-mono">
            {invoice?.paymentTerms || "—"}
          </span>
        </div>

        <div>
          <span className="text-slate-400 block text-xs mb-1">Class</span>
          <span className="font-bold text-slate-900 dark:text-white font-mono">
            {formatClassWithRange(invoice?.invoiceClass)}
          </span>
        </div>

        <div>
          <span className="text-slate-400 block text-xs mb-1">
            Advance rate
          </span>
          <span className="font-bold text-slate-900 dark:text-white font-mono">
            {Math.round(Number(invoice?.advanceRatePercent || 80))}% · ₦
            {Math.round(financedRateAmount).toLocaleString("en-NG")}
          </span>
        </div>

        <div>
          <span className="text-slate-400 block text-xs mb-1">Documents</span>
          <div className="font-bold text-slate-900 dark:text-white font-mono">
            {invoice?.invoiceDocumentUrl ? (
              <button
                type="button"
                onClick={() => void openDocInNewTab(invoice.invoiceDocumentUrl)}
                className="hover:underline text-slate-900 dark:text-white cursor-pointer"
              >
                Invoice
              </button>
            ) : (
              "Invoice"
            )}
            {", "}
            {invoice?.deliveryNoteUrl ? (
              <button
                type="button"
                onClick={() => void openDocInNewTab(invoice.deliveryNoteUrl)}
                className="hover:underline text-slate-900 dark:text-white cursor-pointer"
              >
                delivery note
              </button>
            ) : (
              "delivery note"
            )}
            {", GRN"}
          </div>
        </div>
      </div>
    </div>
  );
}
