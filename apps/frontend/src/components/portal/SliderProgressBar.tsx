"use client";

import React from "react";
import { cn } from "@/lib/cn";

export interface SliderProgressBarProps {
  /** Current active step (1-indexed). */
  currentStep?: number;
  /** Total number of steps in the flow. */
  totalSteps?: number;
  /** Direct percentage override (0 to 100). Wins over currentStep / totalSteps. */
  percent?: number;
  className?: string;
  /** Show the document marker riding the end of the filled track. */
  showIcon?: boolean;
  /** `flat` = full-bleed square track (cards), `pill` = rounded track (dialogs). */
  variant?: "flat" | "pill";
}

/** Small document marker that rides the end of the filled track. */
export function SliderDocIcon({ className }: { className?: string }) {
  return (
    <svg
      width="11"
      height="15"
      viewBox="0 0 11 15"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M1.2 1.2h5.4L9.8 4.4v9.4H1.2z"
        fill="#fff"
        stroke="#0D2242"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M6.4 1.2v3.4h3.4" stroke="#0D2242" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Reusable progress track with a document marker.
 * Supports any number of steps or a direct percent value.
 */
export function SliderProgressBar({
  currentStep = 1,
  totalSteps = 3,
  percent,
  className = "",
  showIcon = true,
  variant = "flat",
}: SliderProgressBarProps) {
  const progressPercent = Math.min(
    100,
    Math.max(
      0,
      percent !== undefined
        ? percent
        : Math.round((currentStep / Math.max(1, totalSteps)) * 100),
    ),
  );

  return (
    <div className={cn("relative h-[6px] w-full", className)}>
      <div
        className={cn(
          "h-full w-full bg-[#E3E7F2] dark:bg-slate-700",
          variant === "pill" && "rounded-full",
        )}
      >
        <div
          className={cn(
            "h-full bg-[#0D2242] transition-[width] duration-300 ease-out dark:bg-[#4DB69D]",
            variant === "pill" && "rounded-full",
          )}
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {showIcon && (
        <div
          className="pointer-events-none absolute bottom-0 z-10 transition-[left] duration-300 ease-out"
          style={{
            left: `${progressPercent}%`,
            transform: progressPercent >= 99 ? "translateX(-100%)" : "translateX(0)",
          }}
        >
          <SliderDocIcon />
        </div>
      )}
    </div>
  );
}

export default SliderProgressBar;
