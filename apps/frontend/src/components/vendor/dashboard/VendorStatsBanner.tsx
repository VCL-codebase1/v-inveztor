"use client";

import React from "react";
import { useVendorPortal } from "@/lib/vendor-portal/store";
import {
  ActiveDashboardMetrics,
  formatNaira,
  formatCompactNaira,
} from "./active/types";

export interface VendorStatsBannerProps {
  isVerified: boolean;
  isLoading?: boolean;
  canSubmitInvoice?: boolean;
  metrics?: ActiveDashboardMetrics;
  onViewStatusClick?: () => void;
  onSubmitInvoiceClick?: () => void;
}

export function VendorStatsBanner({
  isVerified = false,
  isLoading = false,
  canSubmitInvoice,
  metrics,
  onViewStatusClick,
  onSubmitInvoiceClick,
}: VendorStatsBannerProps) {
  const { onboarding } = useVendorPortal();
  const isAction2Done = onboarding.action2Completed;
  const isAction3Done = onboarding.action3Completed;
  const isSubmitInvoiceEnabled =
    canSubmitInvoice ?? (isVerified && isAction2Done && isAction3Done);

  const outstandingFinancing = metrics?.outstandingFinancing ?? 0;
  const pendingCount = metrics?.pendingConfirmationCount ?? 0;
  const liveAuctionsCount = metrics?.liveAuctionsCount ?? 0;
  const totalFinancedYtd = metrics?.totalFinancedYtd ?? 0;
  const invoicesFundedCount = metrics?.invoicesFundedCount ?? 0;

  return (
    <div className="w-full font-jakarta rounded-2xl bg-portal-hero text-white p-5 sm:p-7 shadow-sm transition-all duration-300">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
        {/* Left Side Content */}
        <div className="space-y-1 max-w-xl">
          <p className="text-xs font-semibold text-white/80 tracking-wider">
            {isLoading && !isVerified
              ? "Loading..."
              : isVerified
                ? "Outstanding financing"
                : "Verification"}
          </p>

          {isLoading && !isVerified ? (
            <div className="space-y-2 py-1">
              <div className="h-8 w-44 rounded-lg bg-white/40 animate-pulse" />
              <div className="h-3.5 w-64 rounded-md bg-white/30 animate-pulse" />
            </div>
          ) : isVerified ? (
            <div>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                {formatNaira(outstandingFinancing)}
              </h2>
              <p className="text-xs text-white/90 font-medium flex items-center gap-1.5 pt-0.5">
                <span className="font-semibold">+ 4.2%</span>
                <span className="text-white/80">from last week</span>
              </p>
            </div>
          ) : (
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold font-jakarta tracking-wider text-white leading-tight">
                Your documents are under review
              </h2>
              <p className="text-[10px] text-white/90 leading-relaxed pt-1">
                We will email and SMS you the moment there is an update. Nothing
                is needed from you right now.
              </p>
            </div>
          )}
        </div>

        {/* Right Action Button */}
        <div className="shrink-0 self-start sm:self-center">
          {isLoading && !isVerified ? (
            <div className="w-full sm:w-36 h-10 rounded-xl bg-white/30 animate-pulse" />
          ) : isVerified ? (
            <button
              type="button"
              disabled={!isSubmitInvoiceEnabled}
              onClick={
                isSubmitInvoiceEnabled ? onSubmitInvoiceClick : undefined
              }
              className={`w-full sm:w-auto px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold shadow-xs transition-all text-center whitespace-nowrap ${
                isSubmitInvoiceEnabled
                  ? "bg-white hover:bg-slate-50 text-[#0D2242] cursor-pointer active:scale-95"
                  : "bg-white/60 text-[#0D2242]/50 cursor-not-allowed select-none"
              }`}
            >
              + Submit invoice
            </button>
          ) : (
            <button
              type="button"
              onClick={onViewStatusClick}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-[#0D2242] text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer active:scale-95 text-center"
            >
              View verification status
            </button>
          )}
        </div>
      </div>

      {/* Bottom Metrics Row (4 Columns with vertical dividers) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 pt-6 sm:pt-7 border-t border-white/15 mt-5 sm:mt-6">
        {/* Metric 1 */}
        <div className="md:border-r md:border-white/20 md:pr-4">
          <p className="text-lg sm:text-xl font-bold text-white tracking-tight">
            {isVerified ? pendingCount : "-"}
          </p>
          <p className="text-xs text-white/80 font-medium mt-0.5">
            Pending confirmation
          </p>
        </div>

        {/* Metric 2 */}
        <div className="md:border-r md:border-white/20 md:pr-4">
          <p className="text-lg sm:text-xl font-bold text-white tracking-tight">
            {isVerified ? liveAuctionsCount : "-"}
          </p>
          <p className="text-xs text-white/80 font-medium mt-0.5">
            Live auctions
          </p>
        </div>

        {/* Metric 3 */}
        <div className="md:border-r md:border-white/20 md:pr-4">
          <p className="text-lg sm:text-xl font-bold text-white tracking-tight">
            {isVerified ? formatCompactNaira(totalFinancedYtd) : "₦ -"}
          </p>
          <p className="text-xs text-white/80 font-medium mt-0.5">
            Total financed YTD
          </p>
        </div>

        {/* Metric 4 */}
        <div>
          <p className="text-lg sm:text-xl font-bold text-white tracking-tight">
            {isVerified ? invoicesFundedCount : "-"}
          </p>
          <p className="text-xs text-white/80 font-medium mt-0.5">
            Invoices funded
          </p>
        </div>
      </div>
    </div>
  );
}

export default VendorStatsBanner;
