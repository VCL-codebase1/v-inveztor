'use client';

import React from 'react';
import Link from 'next/link';
import { PORTAL_CARD, PORTAL_CARD_TITLE } from '@/components/portal/ui/card';
import { cn } from '@/lib/cn';
import type { InvoiceItem } from '@/lib/vendor-portal/types';
import { formatNaira } from './types';

interface UpcomingMaturitiesCardProps {
  invoices: InvoiceItem[];
  className?: string;
}

function formatMaturityDate(dateStr?: string): string {
  if (!dateStr) return 'N/A';
  const [y, m, d] = dateStr.slice(0, 10).split('-');
  return y && m && d ? `${d}/${m}/${y}` : dateStr;
}

export function UpcomingMaturitiesCard({ invoices, className }: UpcomingMaturitiesCardProps) {
  // Funded invoices, soonest maturity first.
  const maturities = React.useMemo(
    () =>
      invoices
        .filter((inv) => inv.status === 'funded' || inv.status === 'active')
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 3),
    [invoices],
  );

  return (
    <div className={cn(PORTAL_CARD, 'w-full overflow-hidden', className)}>
      <div className="flex h-[45.4px] items-center px-[17.6px]">
        <h3 className={PORTAL_CARD_TITLE}>Upcoming maturities</h3>
      </div>

      {maturities.length === 0 ? (
        <p className="border-t border-[#EEF0F4] px-[19px] py-6 text-center text-xs text-[#8A96A8]">
          No upcoming maturities yet
        </p>
      ) : (
        maturities.map((inv) => {
          const amount = parseFloat(inv.amountInNaira || '0') || 0;
          return (
            <Link
              key={inv.id}
              href={`/vendors/invoices/${inv.id}`}
              className="flex h-[57px] flex-col justify-center border-t border-[#EEF0F4] px-[19px] transition-colors hover:bg-[#F8FAFD] dark:border-slate-800"
            >
              <span className="truncate font-mono text-[12px] leading-4 font-medium text-[#12171B]">
                {inv.invoiceNumber} · {formatNaira(amount)}
              </span>
              <span className="mt-[3px] text-[10.5px] leading-[14px] text-[#AAABAF]">
                Matures {formatMaturityDate(inv.dueDate)}
              </span>
            </Link>
          );
        })
      )}
    </div>
  );
}

export default UpcomingMaturitiesCard;
