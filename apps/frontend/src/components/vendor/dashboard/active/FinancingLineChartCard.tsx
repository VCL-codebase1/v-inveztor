"use client";

import React, { useMemo } from "react";
import { useRecentMonths } from "@/lib/portal/clock";
import { formatCompactNaira } from "./types";

interface FinancingLineChartCardProps {
  outstandingAmount: number;
}

export function FinancingLineChartCard({
  outstandingAmount,
}: FinancingLineChartCardProps) {
  // Last 8 months ending on the current month (client-only, prerender safe)
  const months = useRecentMonths(8);

  // Compute SVG chart coordinates (width 540, height 150)
  // Generating a smooth curve representing the financing trajectory
  const { pathData, areaData, lastPoint } = useMemo(() => {
    // 8 points scaled to chart dimensions
    const points = [
      { x: 30, y: 120 },
      { x: 95, y: 114 },
      { x: 160, y: 118 },
      { x: 225, y: 104 },
      { x: 290, y: 98 },
      { x: 355, y: 92 },
      { x: 420, y: 78 },
      { x: 485, y: 45 },
    ];

    // Build smooth cubic bezier path
    let p = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const curr = points[i];
      const next = points[i + 1];
      const cp1x = curr.x + (next.x - curr.x) / 2;
      const cp1y = curr.y;
      const cp2x = curr.x + (next.x - curr.x) / 2;
      const cp2y = next.y;
      p += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${next.x} ${next.y}`;
    }

    const area = `${p} L ${points[points.length - 1].x} 150 L ${points[0].x} 150 Z`;

    return {
      pathData: p,
      areaData: area,
      lastPoint: points[points.length - 1],
    };
  }, []);

  return (
    <div className="w-full h-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between pb-3">
        <h3 className="text-sm sm:text-base font-bold text-[#0B1526] dark:text-white">
          Outstanding financing
        </h3>
        <span className="text-sm sm:text-base font-bold font-mono text-[#0B1526] dark:text-white">
          {formatCompactNaira(outstandingAmount)}
        </span>
      </div>

      {/* SVG Chart */}
      <div className="w-full my-auto pt-2">
        <svg
          viewBox="0 0 515 160"
          className="w-full h-36 sm:h-44 overflow-visible"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="financingGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0D2242" stopOpacity="0.28" />
              <stop offset="70%" stopColor="#0D2242" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#0D2242" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Area Fill */}
          <path d={areaData} fill="url(#financingGradient)" />

          {/* Stroke Line */}
          <path
            d={pathData}
            fill="none"
            stroke="#0D2242"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Latest Point Indicator */}
          <circle
            cx={lastPoint.x}
            cy={lastPoint.y}
            r="6"
            fill="#0D2242"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            className="filter drop-shadow-sm"
          />
        </svg>

        {/* Month Labels */}
        <div className="flex items-center justify-between px-2 pt-2 text-[11px] text-[#94A3B8] font-medium select-none">
          {months.map((m, idx) => (
            <span key={idx} className="w-8 text-center">
              {m}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default FinancingLineChartCard;

