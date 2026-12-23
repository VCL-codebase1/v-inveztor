"use client";

import React from "react";

interface InvoiceFinancialSummaryProps {
  invoiceNumber: string;
  principalName?: string;
  numericNaira: number;
  paymentTerms: string;
  poNumber: string;
  dueDate: string;
  discountRatePercent: number;
  financedAmount: number;
  platformFee: number;
  discountAmount: number;
  netPayout: number;
  isHighTicket: boolean;
  isAgreed: boolean;
  onAgreeChange: (val: boolean) => void;
  signerFullName: string;
  onSignerFullNameChange: (val: string) => void;
}

export function InvoiceFinancialSummary({
  invoiceNumber,
  principalName,
  numericNaira,
  paymentTerms,
  poNumber,
  dueDate,
  discountRatePercent,
  financedAmount,
  platformFee,
  discountAmount,
  netPayout,
  isHighTicket,
  isAgreed,
  onAgreeChange,
  signerFullName,
  onSignerFullNameChange,
}: InvoiceFinancialSummaryProps) {
  return (
    <div className="space-y-3 pt-2">
      <h4 className="text-xs font-bold text-[#0D2242] dark:text-[#4DB69D]">
        What you would receive
      </h4>

      {/* Real Vendor-Entered Summary 6-Grid */}
      <div
        className="grid grid-cols-2 gap-y-2 text-xs text-[#64748B] dark:text-slate-300
          border-b border-slate-100 dark:border-slate-800 pb-3"
      >
        <div>
          <span className="text-[10px] uppercase text-[#94A3B8] block">
            Invoice
          </span>
          <span className="font-bold text-[#0B1526] dark:text-white">
            {invoiceNumber || "—"}
          </span>
        </div>
        <div>
          <span className="text-[10px] uppercase text-[#94A3B8] block">
            Principal
          </span>
          <span className="font-bold text-[#0B1526] dark:text-white truncate block">
            {principalName || "—"}
          </span>
        </div>
        <div>
          <span className="text-[10px] uppercase text-[#94A3B8] block">
            Amount (excl. VAT)
          </span>
          <span className="font-bold text-[#0B1526] dark:text-white">
            {numericNaira > 0 ? `₦${numericNaira.toLocaleString()}` : "—"}
          </span>
        </div>
        <div>
          <span className="text-[10px] uppercase text-[#94A3B8] block">
            Payment terms
          </span>
          <span className="font-bold text-[#0B1526] dark:text-white">
            {paymentTerms || "—"}
          </span>
        </div>
        <div>
          <span className="text-[10px] uppercase text-[#94A3B8] block">
            PO number
          </span>
          <span className="font-bold text-[#0B1526] dark:text-white">
            {poNumber || "—"}
          </span>
        </div>
        <div>
          <span className="text-[10px] uppercase text-[#94A3B8] block">
            Due date
          </span>
          <span className="font-bold text-[#0B1526] dark:text-white">
            {dueDate ? new Date(dueDate).toLocaleDateString() : "—"}
          </span>
        </div>
      </div>

      {/* Real Calculation Breakdown Card */}
      <div
        className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60
          border border-slate-200 dark:border-slate-700/60 space-y-2 text-xs font-jakarta"
      >
        <div className="flex justify-between items-center py-0.5">
          <span className="text-slate-600 dark:text-slate-400">
            Invoice in naira
          </span>
          <span className="font-bold text-slate-900 dark:text-white">
            ₦{numericNaira.toLocaleString()}
          </span>
        </div>
        <div className="flex justify-between items-center py-0.5">
          <span className="text-slate-600 dark:text-slate-400">
            Financed (80%)
          </span>
          <span className="font-bold text-slate-900 dark:text-white">
            ₦{financedAmount.toLocaleString()}
          </span>
        </div>
        <div className="flex justify-between items-center py-0.5">
          <span className="text-slate-600 dark:text-slate-400">
            Platform fee (1% + 7.5% VAT)
          </span>
          <span className="font-bold text-slate-900 dark:text-white">
            - ₦{platformFee.toLocaleString()}
          </span>
        </div>
        <div className="flex justify-between items-center py-0.5">
          <span className="text-slate-600 dark:text-slate-400">
            Discount ({discountRatePercent}%)
          </span>
          <span className="font-bold text-slate-900 dark:text-white">
            - ₦{discountAmount.toLocaleString()}
          </span>
        </div>

        <div
          className="border-t border-slate-200 dark:border-slate-700 pt-2 flex
            justify-between items-center text-sm font-extrabold text-[#0B1526] dark:text-white"
        >
          <span>You would receive</span>
          <span>₦{Math.max(0, netPayout).toLocaleString()}</span>
        </div>

        {isHighTicket && (
          <div
            className="p-2 rounded-lg bg-[#EEF2F9]/60 dark:bg-[#0D2242]/60
              text-[#0D2242] dark:text-[#4DB69D] text-[11px] font-medium text-center mt-2"
          >
            High-ticket invoice: your ticket will be split after it is approved.
          </div>
        )}
      </div>

      {/* Green helper note */}
      <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
        The principal pays into your Principal Account, the designated platform
        account
      </p>

      {/* Legal Checkbox & Attestation — Single Straight Line */}
      <div className="pt-2">
        <label
          className="flex items-center gap-2 cursor-pointer select-none text-xs
            text-[#64748B] dark:text-slate-300 whitespace-nowrap overflow-x-auto no-scrollbar py-1"
        >
          <input
            type="checkbox"
            required
            checked={isAgreed}
            onChange={(e) => onAgreeChange(e.target.checked)}
            className="w-4 h-4 shrink-0 rounded text-[#0D2242] border-slate-300 dark:border-slate-600 focus:ring-[#0D2242]"
          />
          <span className="shrink-0">I,</span>
          <span className="inline-block p-px rounded-lg bg-[#CBD5E5] focus-within:bg-[#0D2242] shrink-0">
            <input
              type="text"
              required
              placeholder="your full name"
              value={signerFullName}
              onChange={(e) => onSignerFullNameChange(e.target.value)}
              className="h-14 w-36 sm:w-44 px-2 rounded-[7px] bg-[#F1F2F4] dark:bg-slate-800
                text-xs font-bold text-[#0B1526] dark:text-white placeholder:text-[#94A3B8]
                placeholder:font-normal placeholder:pl-3 focus:outline-none"
            />
          </span>
          <span className="shrink-0 text-xs">
            confirm the details and documents are accurate.
          </span>
        </label>
      </div>
    </div>
  );
}
