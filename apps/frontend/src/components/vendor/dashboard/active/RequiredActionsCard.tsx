'use client';

import React from 'react';
import Link from 'next/link';
import { PORTAL_CARD, PORTAL_CARD_TITLE } from '@/components/portal/ui/card';
import { cn } from '@/lib/cn';
import type { InvoiceItem } from '@/lib/vendor-portal/types';

interface RequiredActionsCardProps {
  invoices: InvoiceItem[];
  className?: string;
}

interface ActionItem {
  id: string;
  title: string;
  subtitle: string;
  tone: 'amber' | 'red';
  invoiceId: string;
}

const TONE = {
  amber: { pill: 'bg-[#FDF0D2]', dot: 'bg-[#D58A0B]' },
  red: { pill: 'bg-[#FDE3E8]', dot: 'bg-[#E0405A]' },
} as const;

export function RequiredActionsCard({ invoices, className }: RequiredActionsCardProps) {
  const actions: ActionItem[] = React.useMemo(() => {
    const items: ActionItem[] = [];
    for (const inv of invoices) {
      if (inv.status === 'rejected_by_principal') {
        items.push({
          id: `rej-${inv.id}`,
          invoiceId: inv.id,
          title: `${inv.invoiceNumber} marked NQFT`,
          subtitle: inv.rejectionReason || 'Principal rejected confirmation',
          tone: 'red',
        });
      } else if (
        inv.status === 'pending_principal_confirmation' &&
        (inv.remindersSentCount ?? 0) > 2
      ) {
        items.push({
          id: `clar-${inv.id}`,
          invoiceId: inv.id,
          title: `${inv.invoiceNumber} needs documents`,
          subtitle: 'principal requested clarification',
          tone: 'amber',
        });
      }
    }
    // Documents first, then NQFT, matching the design order.
    return items.sort((a, b) => (a.tone === b.tone ? 0 : a.tone === 'amber' ? -1 : 1));
  }, [invoices]);

  return (
    <div className={cn(PORTAL_CARD, 'w-full overflow-hidden', className)}>
      <div className="flex h-[46.7px] items-center px-[17.6px]">
        <h3 className={PORTAL_CARD_TITLE}>Required actions</h3>
      </div>

      {actions.length === 0 ? (
        <p className="border-t border-[#EEF0F4] px-[19px] py-6 text-center text-xs text-[#8A96A8]">
          No required actions yet
        </p>
      ) : (
        actions.map((item) => (
          <Link
            key={item.id}
            href={`/vendors/invoices/${item.invoiceId}`}
            className="flex h-[55px] items-center gap-[9.6px] border-t border-[#EEF0F4] px-[19px] transition-colors hover:bg-[#F8FAFD] dark:border-slate-800"
          >
            <span
              className={cn(
                'flex h-[11px] w-5 shrink-0 items-center justify-center rounded-full',
                TONE[item.tone].pill,
              )}
            >
              <span className={cn('size-[5px] rounded-full', TONE[item.tone].dot)} />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[13.2px] leading-4 font-medium text-[#191A1E]">
                {item.title}
              </span>
              <span className="mt-[2px] block truncate text-[11.5px] leading-[14px] text-[#A3A7B0]">
                {item.subtitle}
              </span>
            </span>
          </Link>
        ))
      )}
    </div>
  );
}

export default RequiredActionsCard;
