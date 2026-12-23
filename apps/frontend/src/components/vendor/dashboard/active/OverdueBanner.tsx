'use client';

import React from 'react';
import Link from 'next/link';
import type { PortfolioSnapshot } from '@/lib/vendor-portal/types';
import { formatNaira } from './types';

type Overdue = NonNullable<PortfolioSnapshot['overdue']>;

/** Red collections alert shown above the charts when a funded invoice is unpaid past maturity. */
export function OverdueBanner({ overdue }: { overdue: Overdue }) {
  return (
    <div
      role="alert"
      className="flex h-[41px] items-center gap-[22px] rounded-[10px] border border-[#C16D6B] bg-[#FAB3AD] px-[19px] text-[#993331]"
    >
      <p className="shrink-0 text-[12.5px] leading-4 font-semibold text-[#921C1A]">
        {overdue.invoiceNumber} is {overdue.daysOverdue} day{overdue.daysOverdue === 1 ? '' : 's'}{' '}
        overdue
      </p>
      <p className="min-w-0 flex-1 truncate text-[10.5px] leading-4">
        {overdue.principalName} has not paid. Late fee so far: {formatNaira(overdue.lateFeeNaira)}.
        Daily notices are being sent.
      </p>
      <Link
        href="/vendors/invoices"
        className="shrink-0 text-[12px] leading-4 font-semibold text-[#8E1816] underline underline-offset-2"
      >
        View collection →
      </Link>
    </div>
  );
}

export default OverdueBanner;
