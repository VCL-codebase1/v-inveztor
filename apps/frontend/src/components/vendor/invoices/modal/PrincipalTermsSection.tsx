"use client";

import React from "react";
import { GradientDropdown, type DropdownOption } from "./GradientDropdown";

interface PrincipalTermsSectionProps {
  selectedPrincipalId: string;
  onPrincipalIdChange: (val: string) => void;
  principalOptions: DropdownOption[];
  principalsCount: number;
  paymentTerms: string;
  onPaymentTermsChange: (val: string) => void;
  paymentTermsOptions: DropdownOption[];
  discountRatePercent: number;
}

export function PrincipalTermsSection({
  selectedPrincipalId,
  onPrincipalIdChange,
  principalOptions,
  principalsCount,
  paymentTerms,
  onPaymentTermsChange,
  paymentTermsOptions,
  discountRatePercent,
}: PrincipalTermsSectionProps) {
  return (
    <div className="space-y-3 pt-1">
      <h4 className="text-xs font-bold text-[#0D2242] dark:text-[#4DB69D]">
        Principal and payment terms
      </h4>

      {/* Principal Selection */}
      <div>
        <label className="block text-xs font-bold text-[#0B1526] dark:text-slate-200 mb-1">
          Principal
        </label>
        <GradientDropdown
          value={selectedPrincipalId}
          placeholder={
            principalsCount > 0
              ? "Select approved principal..."
              : "No approved principals added yet"
          }
          options={principalOptions}
          onChange={onPrincipalIdChange}
        />
      </div>

      {/* Payment Terms */}
      <div>
        <label className="block text-xs font-bold text-[#0B1526] dark:text-slate-200 mb-1">
          Payment terms agreed with the principal
        </label>
        <GradientDropdown
          value={paymentTerms}
          options={paymentTermsOptions}
          onChange={onPaymentTermsChange}
        />
      </div>

      {/* Fixed discount rate banner */}
      <div
        className="p-2.5 rounded-lg bg-[#EEF2F9] dark:bg-[#0D2242]/40
          border border-[#D5DEEC] dark:border-[#1B3A63]/50
          text-[#0D2242] dark:text-[#4DB69D] text-xs font-medium"
      >
        Fixed discount rate for this term:{" "}
        <strong className="font-bold">{discountRatePercent}%</strong>
      </div>
    </div>
  );
}
