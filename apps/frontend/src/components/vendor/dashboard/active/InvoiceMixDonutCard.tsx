"use client";

import React from "react";
import { ActiveDashboardMetrics } from "./types";

interface InvoiceMixDonutCardProps {
  metrics: ActiveDashboardMetrics;
}

export function InvoiceMixDonutCard({ metrics }: InvoiceMixDonutCardProps) {
  const {
    settledOrApprovedCount,
    activeAndLiveCount,
    pendingCount,
    nqftCount,
    totalInvoicesCount,
  } = metrics;

  // Donut geometry: r = 44, circumference = 2 * PI * 44 ≈ 276.46
  const radius = 44;
  const circumference = 2 * Math.PI * radius;

  // Compute segment lengths
  const slices = [
    {
      label: "Settled / approved",
      count: settledOrApprovedCount,
      color: "#009951", // green
    },
    {
      label: "Active & live",
      count: activeAndLiveCount,
      color: "#0D2242", // navy
    },
    {
      label: "Pending",
      count: pendingCount,
      color: "#E2B82E", // brand gold
    },
    {
      label: "NQFT",
      count: nqftCount,
      color: "#E0394F", // red
    },
  ];

  // Calculate SVG stroke offsets
  let cumulativeRatio = 0;
  const renderedSlices = slices.map((s) => {
    const ratio = totalInvoicesCount > 0 ? s.count / totalInvoicesCount : 0;
    const strokeDasharray = `${ratio * circumference} ${circumference}`;
    const strokeDashoffset = -cumulativeRatio * circumference;
    cumulativeRatio += ratio;
    return {
      ...s,
      strokeDasharray,
      strokeDashoffset,
    };
  });

  return (
    <div className="w-full h-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
      {/* Header */}
      <h3 className="text-sm sm:text-base font-bold text-[#0B1526] dark:text-white pb-2">
        Invoice mix
      </h3>

      {/* Donut and Legend */}
      <div className="flex flex-row items-center justify-between sm:justify-around gap-4 py-2">
        {/* SVG Donut */}
        <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
            {/* Background Ring */}
            <circle
              cx="60"
              cy="60"
              r={radius}
              stroke="currentColor"
              strokeWidth="14"
              fill="transparent"
              className="text-slate-100 dark:text-slate-800"
            />

            {/* Dynamic Slices */}
            {totalInvoicesCount > 0 &&
              renderedSlices.map(
                (slice, idx) =>
                  slice.count > 0 && (
                    <circle
                      key={idx}
                      cx="60"
                      cy="60"
                      r={radius}
                      stroke={slice.color}
                      strokeWidth="14"
                      strokeDasharray={slice.strokeDasharray}
                      strokeDashoffset={slice.strokeDashoffset}
                      strokeLinecap="butt"
                      fill="transparent"
                      className="transition-all duration-500 ease-out"
                    />
                  ),
              )}
          </svg>

          {/* Center Text */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-2xl font-extrabold text-[#0B1526] dark:text-white font-jakarta leading-none">
              {totalInvoicesCount}
            </span>
            <span className="text-[10px] text-[#64748B] dark:text-slate-400 font-medium mt-0.5">
              invoices
            </span>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-col gap-2.5 flex-1 max-w-52.5">
          {slices.map((slice, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between text-xs gap-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: slice.color }}
                />
                <span className="text-xs text-[#64748B] dark:text-slate-400 truncate">
                  {slice.label}
                </span>
              </div>
              <span className="text-xs font-semibold text-[#0B1526] dark:text-white font-mono shrink-0">
                {slice.count}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default InvoiceMixDonutCard;

