"use client";

import React from "react";
import Link from "next/link";

export interface WhileYouWaitCardProps {
  profileHref?: string;
  onReviewProfile?: () => void;
  onUploadMoreDocs?: () => void;
  onSecureAccount?: () => void;
  className?: string;
}

export function WhileYouWaitCard({
  profileHref = "/vendors/profile",
  onReviewProfile,
  onUploadMoreDocs,
  onSecureAccount,
  className = "",
}: WhileYouWaitCardProps) {
  return (
    <div
      className={`w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between ${className}`}
    >
      <div className="flex items-center justify-between px-5 sm:px-7 py-3.5 border-b border-slate-100 dark:border-slate-800 min-h-8.75">
        <h3 className="text-[14px] sm:text-[15px] font-bold text-[#0B1526] dark:text-white font-jakarta">
          While you wait
        </h3>
      </div>

      <div className="flex-1 flex flex-col justify-between">
        <Link
          href={profileHref}
          onClick={onReviewProfile}
          className="block py-3.5 px-5 sm:px-7 first:pt-3.5 cursor-pointer hover:opacity-50 transition-opacity"
        >
          <p className="text-xs font-semibold text-[#0B1526] dark:text-white">
            Review your profile
          </p>
          <p className="text-[10px] text-[#64748B] dark:text-slate-400 mt-0.5">
            Check the details you submitted
          </p>
        </Link>

        <div
          onClick={onUploadMoreDocs}
          className="py-3.5 px-5 sm:px-7 cursor-pointer hover:opacity-85 transition-opacity border-t border-[#E2E8F2] dark:border-slate-800"
        >
          <p className="text-xs font-semibold text-[#0B1526] dark:text-white">
            Upload more documents
          </p>
          <p className="text-[10px] text-[#64748B] dark:text-slate-400 mt-0.5">
            Optional: CAC annual returns
          </p>
        </div>

        <div
          onClick={onSecureAccount}
          className="py-3.5 px-5 sm:px-7 cursor-pointer hover:opacity-85 transition-opacity border-t border-[#E2E8F2] dark:border-slate-800"
        >
          <p className="text-xs font-semibold text-[#0B1526] dark:text-white">
            Secure your account
          </p>
          <p className="text-[10px] text-[#64748B] dark:text-slate-400 mt-0.5">
            Two-factor sign-in and alerts
          </p>
        </div>
      </div>
    </div>
  );
}
