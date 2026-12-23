'use client';

import React from 'react';
import { PORTAL_CARD, PORTAL_CARD_TITLE } from '@/components/portal/ui/card';
import { useRecentMonths } from '@/lib/portal/clock';
import { cn } from '@/lib/cn';
import { formatCompactNaira } from './types';

interface FinancingLineChartCardProps {
  outstandingAmount: number;
  className?: string;
}

/** Relative outstanding balance over the last 8 months (0 = floor, 1 = ceiling). */
const TREND = [0.416, 0.48, 0.455, 0.59, 0.67, 0.64, 0.78, 0.92];

export function FinancingLineChartCard({
  outstandingAmount,
  className,
}: FinancingLineChartCardProps) {
  // Last 8 months ending on the current month (client-only, prerender safe)
  const months = useRecentMonths(8);

  const coords = TREND.map((v, i) => ({
    x: (i / (TREND.length - 1)) * 100,
    y: (1 - v) * 100,
  }));
  const line = coords.map((p) => `${p.x},${p.y}`).join(' ');
  const area = `0,100 ${line} 100,100`;
  const last = coords[coords.length - 1]!;

  return (
    <div className={cn(PORTAL_CARD, 'relative h-[260px] w-full', className)}>
      <div className="flex items-start justify-between px-[17.6px] pt-[14px]">
        <h3 className={PORTAL_CARD_TITLE}>Outstanding financing</h3>
        <span className="font-mono text-[12px] leading-5 font-bold text-[#15161B]">
          {formatCompactNaira(outstandingAmount)}
        </span>
      </div>

      {/* Plot area */}
      <div className="absolute top-[74.5px] right-[39px] left-[38.6px] h-[137px]">
        <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-[#EBF0F7]" />
        <div aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-[#EBF0F7]" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-[#EBF0F7]" />

        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible"
          role="img"
          aria-label="Outstanding financing over the last 8 months"
        >
          <defs>
            <linearGradient id="financing-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#B7E0FA" />
              <stop offset="100%" stopColor="#F2FAFF" />
            </linearGradient>
          </defs>
          <polygon points={area} fill="url(#financing-area)" />
          <polyline
            points={line}
            fill="none"
            stroke="#0D2242"
            strokeWidth="2.4"
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <span
          aria-hidden
          className="absolute size-[11px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-[#0EA5E9] bg-white"
          style={{ left: `${last.x}%`, top: `${last.y}%` }}
        />
      </div>

      {/* Month labels */}
      <div className="absolute top-[227px] right-[39px] left-[38.6px] h-4 text-[10.5px] text-[#A1A5A8]">
        {months.map((m, i) => (
          <span
            key={`${m}-${i}`}
            className="absolute -translate-x-1/2 leading-4"
            style={{ left: `${(i / Math.max(months.length - 1, 1)) * 100}%` }}
          >
            {m}
          </span>
        ))}
      </div>
    </div>
  );
}

export default FinancingLineChartCard;
