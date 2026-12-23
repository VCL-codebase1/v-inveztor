"use client";

import React from "react";

const STAGES = [
  { id: "submitted", label: "Submitted" },
  { id: "principal_confirmation", label: "principal confirmation" },
  { id: "platform_review", label: "Platform review" },
  { id: "published", label: "Published" },
  { id: "funded", label: "Funded" },
  { id: "active", label: "Active" },
  { id: "matured", label: "Matured" },
  { id: "settled", label: "Settled" },
];

function resolveActiveStageIndex(status: string): number {
  const s = (status || "").toLowerCase();
  if (s === "submitted") return 0;
  if (s === "pending_principal_confirmation" || s.includes("pending")) return 1;
  if (s === "approved_by_principal" || s.includes("approved")) return 2;
  if (s === "live_auction" || s.includes("auction") || s === "published") {
    return 3;
  }
  if (s === "funded") return 4;
  if (s === "active") return 5;
  if (s === "matured" || s === "overdue" || s === "defaulted") return 6;
  if (s === "settled" || s === "repaid") return 7;
  return 1;
}

function DocumentIcon({ className }: { className?: string }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 18 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <path
        d="M5.25 2.25H10.5L14.25 6V15.75H5.25V2.25Z"
        strokeWidth="1.5"
        stroke="currentColor"
      />
      <path d="M10.5 2.25V6H14.25" strokeWidth="1.5" stroke="currentColor" />
    </svg>
  );
}

interface InvoiceDetailStepperProps {
  status?: string;
}

export function InvoiceDetailStepper({
  status = "",
}: InvoiceDetailStepperProps) {
  const activeStage = resolveActiveStageIndex(status);
  const lower = status.toLowerCase();
  const isSettled = lower.includes("settled") || lower === "repaid";

  const progressPercent = isSettled
    ? 100
    : Math.max(0, Math.min(100, (activeStage / (STAGES.length - 1)) * 100));

  return (
    <div className="py-2 px-1 overflow-x-auto">
      <div className="flex items-start justify-between min-w-175 relative">
        {/* Full gray line running through the center of every circle */}
        <div
          className="absolute top-6 left-10 right-10 h-0.5 -translate-y-1/2
            bg-slate-200 dark:bg-slate-800 z-0 overflow-hidden"
        >
          {/* Active gradient progress line */}
          <div
            className="h-full bg-portal-navy
              transition-all duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {STAGES.map((st, idx) => {
          const isPast = isSettled || idx < activeStage;
          const isCurrent = !isSettled && idx === activeStage;

          let labelClasses = "text-slate-400 dark:text-slate-500 font-medium";
          if (isPast) {
            labelClasses = "text-[#0B1526] dark:text-white font-bold";
          } else if (isCurrent) {
            labelClasses = "text-[#0D2242] dark:text-[#4DB69D] font-bold";
          }

          return (
            <div
              key={st.id}
              className="flex flex-col items-center relative z-10 space-y-2.5 text-center w-20 shrink-0"
            >
              {/* Passed stage: Full gradient circle + white document icon */}
              {isPast && (
                <div
                  className="w-12 h-12 shrink-0 rounded-full flex items-center justify-center
                    bg-portal-navy
                    text-white shadow-xs transition-all"
                >
                  <DocumentIcon className="text-white" />
                </div>
              )}

              {/* Next/Current stage: Gradient border + white center + brand blue icon */}
              {isCurrent && (
                <div
                  className="w-12 h-12 shrink-0 rounded-full p-0.5
                    bg-portal-navy
                    shadow-xs transition-all flex items-center justify-center"
                >
                  <div
                    className="w-full h-full rounded-full bg-white dark:bg-slate-900
                      flex items-center justify-center"
                  >
                    <DocumentIcon className="text-[#0D2242] dark:text-[#4DB69D]" />
                  </div>
                </div>
              )}

              {/* Future stage: Gray border + gray document icon */}
              {!isPast && !isCurrent && (
                <div
                  className="w-12 h-12 shrink-0 rounded-full flex items-center justify-center
                    bg-white dark:bg-slate-900 border-2 border-slate-300
                    dark:border-slate-700 text-slate-400 dark:text-slate-500 transition-all"
                >
                  <DocumentIcon className="text-slate-400 dark:text-slate-500" />
                </div>
              )}

              <span
                className={`text-[11px] leading-tight min-h-8 flex items-start justify-center ${labelClasses}`}
              >
                {st.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
