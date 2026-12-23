"use client";

import React from "react";
import { cn } from "@/lib/cn";

export type ChecklistStepState = "done" | "in_review" | "pending";
export type ChecklistActionVariant = "primary" | "secondary" | "faded";

export interface ChecklistActionItemProps {
  title: string;
  subtitle: string;
  state: ChecklistStepState;
  isLoading?: boolean;
  hasTopBorder?: boolean;
  actionLabel?: string;
  actionVariant?: ChecklistActionVariant;
  onActionClick?: () => void;
}

const BUTTON_BASE =
  "h-[38px] w-[118px] shrink-0 rounded-xl text-[13px] font-bold whitespace-nowrap transition-all";

const BUTTON_VARIANTS: Record<ChecklistActionVariant, string> = {
  primary:
    "cursor-pointer bg-portal-navy text-white shadow-[0_8px_18px_rgba(80,170,240,0.32)] hover:bg-[#16305C] active:scale-[0.98]",
  secondary:
    "cursor-pointer bg-white text-[#0D2242] shadow-[0_8px_18px_rgba(80,170,240,0.28)] hover:bg-slate-50 active:scale-[0.98]",
  faded:
    "cursor-pointer bg-white text-[#A9BADB] shadow-[0_8px_18px_rgba(80,170,240,0.22)] hover:bg-slate-50",
};

function DocIcon({ className }: { className?: string }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}

export function ChecklistActionItem({
  title,
  subtitle,
  state,
  isLoading = false,
  hasTopBorder = false,
  actionLabel,
  actionVariant = "primary",
  onActionClick,
}: ChecklistActionItemProps) {
  return (
    <div
      className={cn(
        "flex h-auto min-h-[63.7px] items-center justify-between gap-3 px-4 sm:pr-5",
        hasTopBorder && "border-t border-[#EEF1F7] dark:border-slate-800",
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-4 sm:gap-[33px]">
        <div
          className={cn(
            "flex h-[35px] w-[35px] shrink-0 items-center justify-center rounded-full transition-colors",
            state === "done" && "bg-portal-navy text-white",
            state === "in_review" && "border-[3px] border-[#0D2242] bg-white text-[#0D2242]",
            state === "pending" && "border border-[#28313A] bg-white text-[#0D2242]",
          )}
        >
          <DocIcon />
        </div>

        <div className="min-w-0 flex-1">
          {isLoading ? (
            <div className="space-y-1.5 py-0.5">
              <div className="h-4 w-32 animate-pulse rounded-md bg-slate-200 dark:bg-slate-700" />
              <div className="h-3 w-56 animate-pulse rounded-md bg-slate-100 dark:bg-slate-800" />
            </div>
          ) : (
            <>
              <p className="font-mono text-[13px] leading-4 font-semibold text-[#0B1526] dark:text-white">
                {title}
              </p>
              <p className="mt-0.5 text-[11px] leading-[14px] text-[#8A96A8] dark:text-slate-400">
                {subtitle}
              </p>
            </>
          )}
        </div>
      </div>

      {actionLabel && !isLoading && (
        <button
          type="button"
          onClick={onActionClick}
          className={cn(BUTTON_BASE, BUTTON_VARIANTS[actionVariant])}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
