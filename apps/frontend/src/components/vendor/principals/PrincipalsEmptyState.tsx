"use client";

import React from "react";
import { toast } from "@/lib/portal/toast";
import { BuildingIcon } from "./BuildingIcon";

export interface PrincipalsEmptyStateProps {
  onAddPrincipal: () => void;
  isVerified: boolean;
}

export function PrincipalsEmptyState({
  onAddPrincipal,
  isVerified,
}: PrincipalsEmptyStateProps) {
  const handleButtonClick = () => {
    if (!isVerified) {
      toast.info(
        "Your account review must be approved by compliance before adding principals.",
      );
      return;
    }
    onAddPrincipal();
  };

  return (
    <div className="w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs p-8 sm:p-14 md:p-20 flex flex-col items-center justify-center text-center min-h-115 select-none">
      {/* Icon Container */}
      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#0D22421F] dark:bg-[#0D2242]/50 text-[#0D2242] dark:text-[#4DB69D] flex items-center justify-center mb-5 shadow-2xs">
        <BuildingIcon className="w-8 h-8 sm:w-10 sm:h-10 text-[#0D2242] dark:text-[#4DB69D]" />
      </div>

      {/* Main Title */}
      <h3 className="text-base sm:text-lg font-bold font-jakarta text-[#0B1526] dark:text-white">
        No principals yet
      </h3>

      {/* Description */}
      <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 mt-2 max-w-md leading-relaxed">
        Principals are the large companies that owe you money. Add one, and once
        it is approved you can raise invoices against it.
      </p>

      {/* CTA Button */}
      <button
        type="button"
        onClick={handleButtonClick}
        className="px-6 sm:px-7 py-3 rounded-xl bg-portal-navy text-white text-xs sm:text-sm font-semibold shadow-btn-glow cursor-pointer transition-all active:scale-[0.98] mt-6"
      >
        + Add a principal
      </button>

      {/* Compliance / Guidance Note */}
      <p className="text-xs text-[#94A3B8] dark:text-slate-500 mt-8 sm:mt-10 font-normal">
        They must be blue-chip, with at least 3 successful trades with you.
      </p>
    </div>
  );
}

export default PrincipalsEmptyState;
