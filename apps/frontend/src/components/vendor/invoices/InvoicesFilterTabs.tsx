"use client";

import React from "react";

export type FilterTab =
  | "All"
  | "Pending"
  | "Approved"
  | "Live auction"
  | "Active"
  | "Overdue"
  | "Settled"
  | "NQFT"
  | "Withdrawn";

export const INVOICE_TABS: FilterTab[] = [
  "All",
  "Pending",
  "Approved",
  "Live auction",
  "Active",
  "Overdue",
  "Settled",
  "NQFT",
  "Withdrawn",
];

interface InvoicesFilterTabsProps {
  activeTab: FilterTab;
  onSelectTab: (tab: FilterTab) => void;
  selectedPrincipal?: string | null;
  onClearPrincipal?: () => void;
}

export function InvoicesFilterTabs({
  activeTab,
  onSelectTab,
  selectedPrincipal,
  onClearPrincipal,
}: InvoicesFilterTabsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 select-none pt-1">
      {INVOICE_TABS.map((tab) => {
        const isActive = activeTab === tab;
        const isTabHighlighted =
          isActive && (!selectedPrincipal || tab !== "All");

        return (
          <button
            key={tab}
            type="button"
            onClick={() => onSelectTab(tab)}
            className={`px-4 py-1.5 sm:px-5 sm:py-2 rounded-full text-xs
              transition-all cursor-pointer font-jakarta active:scale-95 shadow-btn-glow ${
                isTabHighlighted
                  ? "bg-portal-navy text-white font-semibold"
                  : "bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-[#475569] dark:text-slate-300 font-medium hover:border-[#D5DEEC] hover:text-[#0D2242]"
              }`}
          >
            {tab}
          </button>
        );
      })}

      {/* Active Principal Filter Pill from screenshot */}
      {selectedPrincipal && (
        <span
          className="inline-flex items-center gap-2 px-4 py-1.5 sm:px-5 sm:py-2 rounded-full text-xs font-semibold
            bg-portal-navy text-white shadow-btn-glow"
        >
          <span>principal:{selectedPrincipal}</span>
          {onClearPrincipal && (
            <button
              type="button"
              onClick={onClearPrincipal}
              className="w-4 h-4 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white cursor-pointer text-[10px] transition-colors leading-none"
              title="Clear principal filter"
              aria-label="Clear principal filter"
            >
              ✕
            </button>
          )}
        </span>
      )}
    </div>
  );
}

export default InvoicesFilterTabs;
