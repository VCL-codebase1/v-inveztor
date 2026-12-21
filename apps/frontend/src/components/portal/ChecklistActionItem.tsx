"use client";

import React from "react";

export interface ChecklistActionItemProps {
  title: string;
  subtitle: string;
  isDone: boolean;
  isUnlocked: boolean;
  isLoading?: boolean;
  hasTopBorder?: boolean;
  doneLabel?: string;
  hideDoneLabelOnMobile?: boolean;
  inReviewBadge?: boolean;
  actionButtonLabel?: string;
  actionButtonEnabled?: boolean;
  onActionClick?: () => void;
}

export function ChecklistActionItem({
  title,
  subtitle,
  isDone,
  isUnlocked,
  isLoading = false,
  hasTopBorder = false,
  doneLabel = "Approved",
  hideDoneLabelOnMobile = false,
  inReviewBadge = false,
  actionButtonLabel,
  actionButtonEnabled = false,
  onActionClick,
}: ChecklistActionItemProps) {
  return (
    <div
      className={`py-4 px-5 sm:px-7 flex items-center justify-between gap-3 sm:gap-4 ${
        hasTopBorder ? "border-t border-[#E2E8F2] dark:border-slate-800" : ""
      }`}
    >
      <div className="flex items-start sm:items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
        <div
          className={`w-9 h-9 rounded-full shrink-0 flex items-center justify-center transition-colors ${
            isDone
              ? "bg-portal-navy text-white"
              : isUnlocked
                ? "border-3 border-[#0D2242] text-[#0D2242] bg-transparent"
                : "border-2 border-slate-200 dark:border-slate-800 text-slate-300 dark:text-slate-600 bg-slate-50/50 dark:bg-slate-900/50"
          }`}
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
        </div>

        <div className="min-w-0 flex-1">
          {isLoading ? (
            <div className="space-y-1.5 py-0.5">
              <div className="h-4 w-32 rounded-md bg-slate-200 dark:bg-slate-700 animate-pulse" />
              <div className="h-3 w-56 rounded-md bg-slate-100 dark:bg-slate-800 animate-pulse" />
            </div>
          ) : (
            <>
              <p
                className={`text-xs sm:text-sm font-semibold tracking-wide font-mono ${
                  isDone
                    ? "text-[#0D2242]"
                    : isUnlocked
                      ? "text-[#0B1526] dark:text-white"
                      : "text-slate-400 dark:text-slate-500"
                }`}
              >
                {title}
              </p>
              <p className="text-xs text-[#64748B] font-jakarta dark:text-slate-400 leading-relaxed">
                {subtitle}
              </p>
            </>
          )}
        </div>
      </div>

      <div className="shrink-0">
        {isLoading ? (
          <div className="h-6 w-20 rounded-full bg-slate-100 dark:bg-slate-800 animate-pulse" />
        ) : isDone ? (
          doneLabel || hideDoneLabelOnMobile ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-full whitespace-nowrap">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <span className={hideDoneLabelOnMobile ? "hidden sm:inline" : ""}>
                {doneLabel}
              </span>
            </span>
          ) : null
        ) : inReviewBadge ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 rounded-full whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            <span>In review</span>
          </span>
        ) : actionButtonLabel ? (
          <button
            type="button"
            disabled={!actionButtonEnabled}
            onClick={actionButtonEnabled ? onActionClick : undefined}
            className={`px-6 py-2.5 rounded-xl text-sm font-bold font-jakarta transition-all whitespace-nowrap shadow-btn-glow ${
              actionButtonEnabled
                ? "bg-portal-navy text-white cursor-pointer active:scale-95"
                : "bg-white dark:bg-slate-800 text-[#0D224266] dark:text-slate-500 cursor-not-allowed select-none border border-slate-200 dark:border-slate-800"
            }`}
          >
            {actionButtonLabel}
          </button>
        ) : null}
      </div>
    </div>
  );
}
