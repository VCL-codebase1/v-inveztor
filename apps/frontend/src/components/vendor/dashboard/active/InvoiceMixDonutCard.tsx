'use client';

import React from 'react';
import { PORTAL_CARD, PORTAL_CARD_TITLE } from '@/components/portal/ui/card';
import { cn } from '@/lib/cn';
import { ActiveDashboardMetrics } from './types';

interface InvoiceMixDonutCardProps {
  metrics: ActiveDashboardMetrics;
  className?: string;
}

const RADIUS = 39;
const STROKE = 12;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function InvoiceMixDonutCard({ metrics, className }: InvoiceMixDonutCardProps) {
  const {
    settledOrApprovedCount,
    activeAndLiveCount,
    pendingCount,
    nqftCount,
    totalInvoicesCount,
  } = metrics;

  const slices = [
    { label: 'Settled / verified', count: settledOrApprovedCount, color: '#1FA463' },
    { label: 'Listed & funded', count: activeAndLiveCount, color: '#0CAAF3' },
    { label: 'Under review', count: pendingCount, color: '#C67C0F' },
    { label: 'Rejected / overdue', count: nqftCount, color: '#DC344E' },
  ];

  let cumulative = 0;
  const arcs = slices.map((s) => {
    const ratio = totalInvoicesCount > 0 ? s.count / totalInvoicesCount : 0;
    const arc = {
      ...s,
      dash: `${ratio * CIRCUMFERENCE} ${CIRCUMFERENCE}`,
      offset: -cumulative * CIRCUMFERENCE,
    };
    cumulative += ratio;
    return arc;
  });

  return (
    <div className={cn(PORTAL_CARD, 'relative h-[260px] w-full', className)}>
      <div className="px-[17.6px] pt-[14px]">
        <h3 className={PORTAL_CARD_TITLE}>Invoice mix</h3>
      </div>

      {/* Donut */}
      <div className="absolute top-[53px] left-[23.8px] size-[90px]">
        <svg viewBox="0 0 90 90" className="size-full -rotate-90" aria-hidden>
          <circle cx="45" cy="45" r={RADIUS} fill="none" stroke="#EEF1F6" strokeWidth={STROKE} />
          {totalInvoicesCount > 0 &&
            arcs.map(
              (a) =>
                a.count > 0 && (
                  <circle
                    key={a.label}
                    cx="45"
                    cy="45"
                    r={RADIUS}
                    fill="none"
                    stroke={a.color}
                    strokeWidth={STROKE}
                    strokeDasharray={a.dash}
                    strokeDashoffset={a.offset}
                  />
                ),
            )}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-grotesk text-[18px] leading-5 font-bold text-[#0B1526]">
            {totalInvoicesCount}
          </span>
          <span className="text-[8px] leading-3 text-[#A0A6B0]">invoices</span>
        </div>
      </div>

      {/* Legend */}
      <ul className="absolute top-[54px] right-[20px] left-[136px] flex flex-col gap-[7.6px]">
        {slices.map((s) => (
          <li key={s.label} className="flex h-4 items-center justify-between">
            <span className="flex min-w-0 items-center gap-[10px]">
              <span
                className="size-[9px] shrink-0 rounded-[2.5px]"
                style={{ backgroundColor: s.color }}
              />
              <span className="truncate text-[11.8px] text-[#767A7D]">{s.label}</span>
            </span>
            <span className="shrink-0 text-[11.8px] font-semibold text-[#323338]">{s.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default InvoiceMixDonutCard;
