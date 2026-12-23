"use client";

import React from "react";
import { InvoiceIcon } from "./InvoiceIcon";

interface InvoicesHeroBannerProps {
  totalCount?: number;
  totalValue?: number;
  isLoading?: boolean;
}

export function InvoicesHeroBanner({
  totalCount = 0,
  totalValue = 0,
  isLoading = false,
}: InvoicesHeroBannerProps) {
  const formattedValue = new Intl.NumberFormat("en-NG", {
    maximumFractionDigits: 0,
  }).format(totalValue);

  return (
    <div className="w-full font-jakarta rounded-2xl bg-portal-hero text-white p-5 sm:p-7 shadow-sm flex sm:flex-row sm:items-center justify-between gap-5 transition-all">
      <div className="space-y-2 max-w-xl flex-1">
        <h2 className="text-xl sm:text-2xl font-bold font-jakarta tracking-wide text-white leading-tight">
          Your invoices
        </h2>
        <p className="text-xs sm:text-sm text-white/90 leading-relaxed font-normal">
          Track every invoice from submission through confirmation, auction and
          settlement.
        </p>

        {/* Dynamic Badges matching user's convention */}
        <div className="flex flex-wrap items-center gap-2 pt-1.5">
          {isLoading ? (
            <>
              <div className="h-5.5 w-20 rounded-full bg-white/20 animate-pulse" />
              <div className="h-5.5 w-24 rounded-full bg-white/20 animate-pulse" />
            </>
          ) : (
            <>
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F8F8F85C] backdrop-blur-xs border border-white/25 text-[9px] font-normal text-white">
                {totalCount} {totalCount === 1 ? "invoice" : "invoices"}
              </span>
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F8F8F85C] backdrop-blur-xs border border-white/25 text-[9px] font-normal text-white">
                ₦{formattedValue} total value
              </span>
            </>
          )}
        </div>
      </div>

      {/* Right Glass Card with Invoice Icon */}
      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-white/20 border border-white/30 shadow-md shrink-0 flex items-center justify-center self-start sm:self-center transition-transform hover:scale-105">
        <div className="w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center">
          <InvoiceIcon
            stroke="#0D2242"
            width={32}
            height={32}
            strokeWidth={2.4}
          />
        </div>
      </div>
    </div>
  );
}

export default InvoicesHeroBanner;
