"use client";

import React from "react";

interface InvoiceDocumentsSectionProps {
  invoiceFile: File | null;
  onInvoiceFileChange: (file: File | null) => void;
  deliveryNoteFile: File | null;
  onDeliveryNoteFileChange: (file: File | null) => void;
}

export function InvoiceDocumentsSection({
  invoiceFile,
  onInvoiceFileChange,
  deliveryNoteFile,
  onDeliveryNoteFileChange,
}: InvoiceDocumentsSectionProps) {
  return (
    <div className="space-y-3 pt-1">
      <div>
        <h4 className="text-xs font-bold text-[#0D2242] dark:text-[#4DB69D]">
          Documents
        </h4>
        <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5">
          The package the principal will check against
        </p>
      </div>

      {/* Acknowledged Invoice */}
      <div className="space-y-1">
        <label className="block text-xs font-bold text-[#0B1526] dark:text-slate-200">
          Acknowledged Invoice
        </label>
        <div
          className="rounded-xl border border-dashed border-[#0D2242]/70 dark:border-[#4DB69D]/50
            bg-[#F8FAFC] dark:bg-slate-800/50 p-3 flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-3 min-w-0">
            <label
              className="shrink-0 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-700
                border border-slate-200 dark:border-slate-600 text-xs font-semibold
                text-[#0B1526] dark:text-slate-100 hover:bg-slate-50 transition-colors
                cursor-pointer shadow-2xs"
            >
              Choose File
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    onInvoiceFileChange(e.target.files[0]);
                  }
                }}
                className="hidden"
              />
            </label>
            <span className="text-xs text-[#64748B] dark:text-slate-400 truncate max-w-xs">
              {invoiceFile ? invoiceFile.name : "No file selected"}
            </span>
          </div>
        </div>
      </div>

      {/* Delivery Note */}
      <div className="space-y-1">
        <label className="block text-xs font-bold text-[#0B1526] dark:text-slate-200">
          Delivery note
        </label>
        <div
          className="rounded-xl border border-dashed border-[#0D2242]/70 dark:border-[#4DB69D]/50
            bg-[#F8FAFC] dark:bg-slate-800/50 p-3 flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-3 min-w-0">
            <label
              className="shrink-0 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-700
                border border-slate-200 dark:border-slate-600 text-xs font-semibold
                text-[#0B1526] dark:text-slate-100 hover:bg-slate-50 transition-colors
                cursor-pointer shadow-2xs"
            >
              Choose File
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    onDeliveryNoteFileChange(e.target.files[0]);
                  }
                }}
                className="hidden"
              />
            </label>
            <span className="text-xs text-[#64748B] dark:text-slate-400 truncate max-w-xs">
              {deliveryNoteFile ? deliveryNoteFile.name : "No file selected"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
