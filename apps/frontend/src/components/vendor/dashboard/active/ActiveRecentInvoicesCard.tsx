'use client';

import React from 'react';
import Link from 'next/link';
import { PORTAL_CARD, PORTAL_CARD_TITLE } from '@/components/portal/ui/card';
import { cn } from '@/lib/cn';
import type { InvoiceItem } from '@/lib/vendor-portal/types';
import { formatNaira } from './types';

interface ActiveRecentInvoicesCardProps {
  invoices: InvoiceItem[];
  className?: string;
}

const AVATAR_PALETTE = [
  'bg-[#F9F8E3] text-[#7A7A3A]',
  'bg-[#E4F7E4] text-[#3E6B45]',
  'bg-[#E3F6F0] text-[#3B7D69]',
  'bg-[#E0F9F5] text-[#2E7A6C]',
];

function avatarClass(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length]!;
}

function getInitials(name: string): string {
  const [first, second] = name.trim().split(/\s+/).filter(Boolean);
  if (!first) return 'PR';
  if (!second) return first.slice(0, 2).toUpperCase();
  return (first.charAt(0) + second.charAt(0)).toUpperCase();
}

const PILL =
  'inline-flex h-5 items-center gap-[5px] rounded-full px-[6px] text-[10.5px] leading-none font-semibold whitespace-nowrap';

function StatusPill({ status }: { status: InvoiceItem['status'] }) {
  const map: Record<string, { label: string; pill: string; dot: string }> = {
    approved_by_principal: {
      label: 'Verified',
      pill: 'bg-[#E7F2EC] text-[#219568]',
      dot: 'bg-[#219568]',
    },
    settled: { label: 'Settled', pill: 'bg-[#E7F2EC] text-[#219568]', dot: 'bg-[#219568]' },
    pending_principal_confirmation: {
      label: 'Under review',
      pill: 'bg-[#FDF0D2] text-[#B27920]',
      dot: 'bg-[#D58A0B]',
    },
    live_auction: { label: 'Listed', pill: 'bg-[#E6EEF9] text-[#111D33]', dot: 'bg-[#111D33]' },
    funded: { label: 'Funded', pill: 'bg-[#E6EEF9] text-[#111D33]', dot: 'bg-[#111D33]' },
    active: { label: 'Funded', pill: 'bg-[#E6EEF9] text-[#111D33]', dot: 'bg-[#111D33]' },
    matured: { label: 'Matured', pill: 'bg-[#E6EEF9] text-[#111D33]', dot: 'bg-[#111D33]' },
    rejected_by_principal: {
      label: 'Rejected',
      pill: 'bg-[#FDE3E4] text-[#C63C5D]',
      dot: 'bg-[#DC344E]',
    },
    overdue: { label: 'Overdue', pill: 'bg-[#FDE3E4] text-[#C63C5D]', dot: 'bg-[#DC344E]' },
    withdrawn: { label: 'Withdrawn', pill: 'bg-[#F1F3F7] text-[#6B7280]', dot: 'bg-[#9AA3B2]' },
  };
  const v = map[status] ?? map.active!;
  return (
    <span className={cn(PILL, v.pill)}>
      <span className={cn('size-[5px] rounded-full', v.dot)} />
      {v.label}
    </span>
  );
}

const GRID = 'grid grid-cols-[140.4px_minmax(0,1fr)_120px_36px_158px] items-center pl-[17.6px]';

export function ActiveRecentInvoicesCard({ invoices, className }: ActiveRecentInvoicesCardProps) {
  const recent = invoices.slice(0, 5);

  return (
    <div className={cn(PORTAL_CARD, 'w-full overflow-hidden', className)}>
      <div className="flex h-[50px] items-center justify-between px-[17.6px]">
        <h3 className={PORTAL_CARD_TITLE}>Recent invoices</h3>
        <Link
          href="/vendors/invoices"
          className="text-[10.5px] font-semibold text-[#18212A] hover:underline"
        >
          View all →
        </Link>
      </div>

      {recent.length === 0 ? (
        <p className="border-t border-[#EEF0F4] py-8 text-center text-xs text-[#8A96A8]">
          No recent invoices yet
        </p>
      ) : (
        <div role="table" className="w-full">
          <div
            role="row"
            className={cn(GRID, 'h-[30px] bg-[#EDF1FA] text-[10.5px] text-[#959BA9]')}
          >
            <span role="columnheader">Invoice</span>
            <span role="columnheader">principal</span>
            <span role="columnheader" className="text-right">
              Amount
            </span>
            <span aria-hidden />
            <span role="columnheader">Status</span>
          </div>

          {recent.map((inv) => {
            const amount = parseFloat(inv.amountInNaira || '0') || 0;
            return (
              <Link
                key={inv.id}
                role="row"
                href={`/vendors/invoices/${inv.id}`}
                className={cn(
                  GRID,
                  'h-[51.8px] border-t border-[#F0F2F6] transition-colors first:border-t-0 hover:bg-[#F8FAFD]',
                )}
              >
                <span role="cell" className="font-mono text-[12px] text-[#262A2F]">
                  {inv.invoiceNumber}
                </span>
                <span role="cell" className="flex min-w-0 items-center gap-3">
                  <span
                    className={cn(
                      'flex size-[27px] shrink-0 items-center justify-center rounded-[7px] text-[9.5px] font-semibold',
                      avatarClass(inv.principalName || ''),
                    )}
                  >
                    {getInitials(inv.principalName || '')}
                  </span>
                  <span className="truncate text-[12.5px] text-[#30313A]">
                    {inv.principalName || 'Unknown'}
                  </span>
                </span>
                <span
                  role="cell"
                  className="text-right font-mono text-[12px] font-semibold text-[#16191E]"
                >
                  {formatNaira(amount)}
                </span>
                <span aria-hidden />
                <span role="cell">
                  <StatusPill status={inv.status} />
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ActiveRecentInvoicesCard;
