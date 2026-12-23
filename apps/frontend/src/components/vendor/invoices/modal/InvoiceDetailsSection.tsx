"use client";

import React from "react";
import { GradientDropdown, type DropdownOption } from "./GradientDropdown";

interface InvoiceDetailsSectionProps {
  invoiceNumber: string;
  onInvoiceNumberChange: (val: string) => void;
  invoiceDate: string;
  onInvoiceDateChange: (val: string) => void;
  dueDate: string;
  onDueDateChange: (val: string) => void;
  poNumber: string;
  onPoNumberChange: (val: string) => void;
  grnNumber: string;
  onGrnNumberChange: (val: string) => void;
  currency: "NGN" | "USD";
  onCurrencyChange: (val: "NGN" | "USD") => void;
  amountInDollars: string;
  onAmountInDollarsChange: (val: string) => void;
  amountInNaira: string;
  onAmountInNairaChange: (val: string) => void;
  exchangeRate: number;
  invoiceClass: string;
  onInvoiceClassChange: (val: string) => void;
  currencyOptions: DropdownOption[];
  invoiceClassOptions: DropdownOption[];
}

export function InvoiceDetailsSection({
  invoiceNumber,
  onInvoiceNumberChange,
  invoiceDate,
  onInvoiceDateChange,
  dueDate,
  onDueDateChange,
  poNumber,
  onPoNumberChange,
  grnNumber,
  onGrnNumberChange,
  currency,
  onCurrencyChange,
  amountInDollars,
  onAmountInDollarsChange,
  amountInNaira,
  onAmountInNairaChange,
  exchangeRate,
  invoiceClass,
  onInvoiceClassChange,
  currencyOptions,
  invoiceClassOptions,
}: InvoiceDetailsSectionProps) {
  const gradientBoxClass = `
    p-[1.2px] rounded-xl
    bg-[#CBD5E5] focus-within:bg-[#0D2242]
    focus-within:shadow-[0_10px_25px_-3px_rgba(13,34,66,0.30),0_4px_12px_rgba(13,34,66,0.16)]
    transition-all
  `;

  const inputClass = `
    w-full h-10 px-3.5 rounded-[10.8px]
    bg-[#F1F2F4] dark:bg-slate-800/90
    text-xs font-semibold text-[#0B1526] dark:text-slate-100
    placeholder:text-[#94A3B8] focus:outline-none
  `;

  return (
    <div className="space-y-3">
      <h4 className="text-xs font-bold text-[#0D2242] dark:text-[#4DB69D]">
        Invoice details
      </h4>

      {/* Invoice Number */}
      <div>
        <label className="block text-xs font-bold text-[#0B1526] dark:text-slate-200 mb-1">
          Invoice number
        </label>
        <div className={gradientBoxClass}>
          <input
            type="text"
            required
            placeholder="INV-0056"
            value={invoiceNumber}
            onChange={(e) => onInvoiceNumberChange(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      {/* Invoice Date & Due Date */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold text-[#0B1526] dark:text-slate-200 mb-1">
            Invoice date
          </label>
          <div className={gradientBoxClass}>
            <input
              type="date"
              required
              value={invoiceDate}
              onChange={(e) => onInvoiceDateChange(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0B1526] dark:text-slate-200 mb-1">
            Due date
          </label>
          <div className={gradientBoxClass}>
            <input
              type="date"
              required
              value={dueDate}
              onChange={(e) => onDueDateChange(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* PO Number & GRN */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold text-[#0B1526] dark:text-slate-200 mb-1">
            PO number
          </label>
          <div className={gradientBoxClass}>
            <input
              type="text"
              required
              placeholder="PO-123-G"
              value={poNumber}
              onChange={(e) => onPoNumberChange(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0B1526] dark:text-slate-200 mb-1">
            GRN{" "}
            <span className="font-normal text-[#64748B] dark:text-slate-400">
              (Optional)
            </span>
          </label>
          <div className={gradientBoxClass}>
            <input
              type="text"
              placeholder="GRN-12345"
              value={grnNumber}
              onChange={(e) => onGrnNumberChange(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* Invoice Class */}
      <div>
        <label className="block text-xs font-bold text-[#0B1526] dark:text-slate-200 mb-1">
          Invoice class
        </label>
        <GradientDropdown
          value={invoiceClass}
          options={invoiceClassOptions}
          onChange={onInvoiceClassChange}
        />
      </div>

      {/* Currency Dropdown */}
      <div>
        <label className="block text-xs font-bold text-[#0B1526] dark:text-slate-200 mb-1">
          Invoice currency
        </label>
        <GradientDropdown
          value={currency}
          options={currencyOptions}
          onChange={(val) => onCurrencyChange(val as "NGN" | "USD")}
        />
      </div>

      {/* Amount in Dollars & Naira */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold text-[#0B1526] dark:text-slate-200 mb-1">
            Amount in dollars ($)
          </label>
          {currency === "NGN" ? (
            <div className="p-[1.2px] rounded-xl bg-slate-200 dark:bg-slate-800 transition-all">
              <input
                type="text"
                disabled
                placeholder="0"
                value={amountInDollars}
                className="w-full h-10 px-3.5 rounded-[10.8px] bg-[#E2E8F0]/60 dark:bg-slate-800/50
                  text-xs font-medium text-slate-400 placeholder:text-slate-400
                  cursor-not-allowed focus:outline-none"
              />
            </div>
          ) : (
            <div className={gradientBoxClass}>
              <input
                type="text"
                placeholder="0"
                value={amountInDollars}
                onChange={(e) => {
                  const clean = e.target.value.replace(/[^0-9.]/g, "");
                  onAmountInDollarsChange(clean);
                }}
                className={inputClass}
              />
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0B1526] dark:text-slate-200 mb-1">
            Amount in naira (₦, excl. VAT)
          </label>
          {currency === "USD" ? (
            <div className="p-[1.2px] rounded-xl bg-slate-200 dark:bg-slate-800 transition-all">
              <input
                type="text"
                readOnly
                placeholder="0"
                value={amountInNaira}
                className="w-full h-10 px-3.5 rounded-[10.8px] bg-[#E2E8F0]/60 dark:bg-slate-800/50
                  text-xs font-bold text-[#0B1526] dark:text-white
                  cursor-not-allowed focus:outline-none"
              />
            </div>
          ) : (
            <div className={gradientBoxClass}>
              <input
                type="text"
                required
                placeholder="0"
                value={amountInNaira}
                onChange={(e) => {
                  const clean = e.target.value.replace(/[^0-9.]/g, "");
                  const num = parseFloat(clean);
                  onAmountInNairaChange(isNaN(num) ? "" : num.toLocaleString());
                }}
                className={inputClass}
              />
            </div>
          )}
        </div>
      </div>

      {/* Dynamic conversion helper text */}
      <p className="text-[11px] text-[#64748B] dark:text-slate-400 leading-tight">
        Dollar invoices are converted to naira at ₦
        {exchangeRate.toLocaleString()} per $1 (sample rate). Financing is
        worked out on the naira amount.
      </p>
    </div>
  );
}
