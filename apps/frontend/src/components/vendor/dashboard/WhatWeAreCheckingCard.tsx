"use client";

import React from "react";
import type {
  VerificationChecksState,
  VerificationCheckStatus,
} from "@/lib/vendor-portal/types";

export interface WhatWeAreCheckingCardProps {
  checks: VerificationChecksState;
  checkDetails: {
    businessInfoSub: string;
    registrationDocsSub: string;
    taxVatSub: string;
    locationSub: string;
    directorsSub: string;
    contactPersonsSub: string;
    bankSub: string;
    guarantorsSub: string;
    pinSub: string;
  };
  isLoading?: boolean;
  onDetailsClick?: () => void;
  className?: string;
}

export function WhatWeAreCheckingCard({
  checks,
  checkDetails,
  isLoading = false,
  onDetailsClick,
  className = "",
}: WhatWeAreCheckingCardProps) {
  const items: Array<{
    key: keyof VerificationChecksState;
    title: string;
    subtitle: string;
    status: VerificationCheckStatus;
  }> = [
    {
      key: "businessInformation",
      title: "Business information",
      subtitle: checkDetails.businessInfoSub,
      status: checks.businessInformation,
    },
    {
      key: "registrationDocuments",
      title: "Registration documents",
      subtitle: checkDetails.registrationDocsSub,
      status: checks.registrationDocuments,
    },
    {
      key: "taxAndVat",
      title: "Tax and VAT",
      subtitle: checkDetails.taxVatSub,
      status: checks.taxAndVat,
    },
    {
      key: "businessLocation",
      title: "Business location",
      subtitle: checkDetails.locationSub,
      status: checks.businessLocation,
    },
    {
      key: "directorsShareholders",
      title: "Directors & shareholders",
      subtitle: checkDetails.directorsSub,
      status: checks.directorsShareholders,
    },
    {
      key: "contactPersons",
      title: "Contact persons",
      subtitle: checkDetails.contactPersonsSub,
      status: checks.contactPersons,
    },
    {
      key: "bankAccount",
      title: "Bank account",
      subtitle: checkDetails.bankSub,
      status: checks.bankAccount,
    },
    {
      key: "guarantors",
      title: "Guarantors",
      subtitle: checkDetails.guarantorsSub,
      status: checks.guarantors,
    },
    {
      key: "transactionPin",
      title: "Transaction PIN",
      subtitle: checkDetails.pinSub,
      status: checks.transactionPin,
    },
  ];

  const renderStatusPill = (status: VerificationCheckStatus) => {
    switch (status) {
      case "verified":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold bg-[#DCFCE7] dark:bg-emerald-950/50 text-[#16A34A] dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
            <span>Verified</span>
          </span>
        );
      case "in_review":
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold bg-[#EEF2F9] dark:bg-[#0D2242]/50 text-[#0D2242] dark:text-[#4DB69D] border border-[#D5DEEC] dark:border-[#1B3A63]/30 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#0D2242]" />
            <span>In review</span>
          </span>
        );
      case "action_required":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold bg-[#FEF3C7] dark:bg-amber-950/50 text-[#D97706] dark:text-amber-400 border border-amber-100 dark:border-amber-900/30 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#D97706] animate-pulse" />
            <span>Action required</span>
          </span>
        );
      case "rejected":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold bg-[#FEE2E2] dark:bg-red-950/50 text-[#DC2626] dark:text-red-400 border border-red-100 dark:border-red-900/30 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]" />
            <span>Rejected</span>
          </span>
        );
    }
  };

  return (
    <div
      id="what-we-are-checking"
      className={`w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between ${className}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-5 sm:px-7 sm:pt-7 pb-3.5 border-b border-slate-100 dark:border-slate-800 min-h-8.75">
        <h3 className="text-[14px] sm:text-[15px] font-bold text-[#0B1526] dark:text-white font-jakarta">
          What we are checking
        </h3>
        <button
          type="button"
          onClick={onDetailsClick}
          className="text-xs sm:text-sm font-semibold text-[#0D2242] hover:underline flex items-center gap-1 cursor-pointer"
        >
          <span>Details</span>
          <span>→</span>
        </button>
      </div>

      {/* Verification Items List */}
      <div className="flex-1 flex flex-col justify-between text-sm">
        {items.map((item) => (
          <div
            key={item.key}
            className="px-5 sm:px-7 py-3 sm:py-3.5 flex items-center justify-between gap-3 sm:gap-4 border-t border-[#E2E8F2] dark:border-slate-800/80"
          >
            <div className="min-w-0 flex-1 pr-2">
              <p className="text-xs sm:text-sm font-bold text-[#0B1526] dark:text-white truncate font-mono">
                {item.title}
              </p>
              {isLoading ? (
                <div className="h-3 w-44 max-w-[80%] bg-slate-200/80 dark:bg-slate-800 rounded animate-pulse mt-1" />
              ) : (
                <p className="text-xs text-[#8A96A8] dark:text-slate-400 truncate mt-0.5">
                  {item.subtitle}
                </p>
              )}
            </div>

            <div className="shrink-0">{renderStatusPill(item.status)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default WhatWeAreCheckingCard;
