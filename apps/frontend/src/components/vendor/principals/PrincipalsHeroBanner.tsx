"use client";

import React from "react";
import { BuildingIcon } from "./BuildingIcon";

export interface PrincipalsHeroBannerProps {
  totalCount: number;
  approvedCount: number;
  isLoading?: boolean;
}

export function PrincipalsHeroBanner({
  totalCount,
  approvedCount,
  isLoading = false,
}: PrincipalsHeroBannerProps) {
  return (
    <div className="w-full font-jakarta rounded-2xl bg-portal-hero text-white p-5 sm:p-7 shadow-sm flex sm:flex-row sm:items-center justify-between gap-5">
      <div className="space-y-1.5 max-w-xl">
        <h2 className="text-xl sm:text-2xl font-bold font-jakarta tracking-wide text-white leading-tight">
          Your principals
        </h2>
        {isLoading ? (
          <div className="h-3.5 w-72 rounded bg-white/40 animate-pulse my-1" />
        ) : (
          <p className="text-xs text-white/90 leading-relaxed">
            Blue-chip buyers you can raise invoices against, each approved by
            compliance.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-2">
          {isLoading ? (
            <>
              <div className="h-6 w-20 rounded-full bg-white/20 animate-pulse" />
              <div className="h-6 w-24 rounded-full bg-white/20 animate-pulse" />
            </>
          ) : (
            <>
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F8F8F85C] backdrop-blur-xs border border-white/25 text-[9px] font-normal text-white">
                {totalCount} {totalCount === 1 ? "principal" : "principals"}
              </span>
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F8F8F85C] backdrop-blur-xs border border-white/25 text-[9px] font-normal text-white">
                {approvedCount} approved
              </span>
            </>
          )}
        </div>
      </div>

      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-white/20 border border-white/30 shadow-md shrink-0 flex items-center justify-center text-white">
        <BuildingIcon className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
      </div>
    </div>
  );
}

export default PrincipalsHeroBanner;
