'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { PORTAL_CARD, PORTAL_CARD_TITLE } from '@/components/portal/ui/card';
import { cn } from '@/lib/cn';
import type { InvoiceItem } from '@/lib/vendor-portal/types';
import { formatNaira } from './types';

interface AuctionsAwaitingCardProps {
  invoices: InvoiceItem[];
  className?: string;
}

function pad(n: number) {
  return String(n).padStart(2, '0');
}

function formatClock(totalSeconds: number) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

/** Counts down from the mocked auction clock; "Bidding closed" at zero. */
function AuctionStatus({ bids, closesInSeconds }: { bids: number; closesInSeconds: number }) {
  const [left, setLeft] = useState(closesInSeconds);

  useEffect(() => {
    if (closesInSeconds <= 0) return;
    const id = window.setInterval(() => setLeft((v) => Math.max(0, v - 1)), 1000);
    return () => window.clearInterval(id);
  }, [closesInSeconds]);

  const bidLabel = `${bids} bid${bids === 1 ? '' : 's'}`;
  return (
    <>
      {bidLabel} · {left > 0 ? `Closes in ${formatClock(left)}` : 'Bidding closed'}
    </>
  );
}

export function AuctionsAwaitingCard({ invoices, className }: AuctionsAwaitingCardProps) {
  const auctions = invoices.filter((inv) => inv.status === 'live_auction');

  return (
    <div className={cn(PORTAL_CARD, 'w-full overflow-hidden', className)}>
      <div className="flex h-[46.7px] items-center px-[17.6px]">
        <h3 className={PORTAL_CARD_TITLE}>Auctions awaiting your decision</h3>
      </div>

      {auctions.length === 0 ? (
        <p className="border-t border-[#EEF0F4] px-[17.6px] py-7 text-center text-xs text-[#8A96A8]">
          No auctions awaiting your decision yet
        </p>
      ) : (
        auctions.map((auction) => {
          const amount = parseFloat(auction.amountInNaira || '0') || 0;
          return (
            <div
              key={auction.id}
              className="flex h-[57px] items-center justify-between gap-3 border-t border-[#EEF0F4] px-[17.6px] dark:border-slate-800"
            >
              <div className="min-w-0">
                <p className="truncate font-mono text-[12.5px] leading-4 font-medium text-[#171A23] dark:text-white">
                  {auction.invoiceNumber} · {formatNaira(amount)}
                </p>
                <p className="mt-[3px] truncate text-[11.2px] leading-[14px] text-[#A8ABB0]">
                  <AuctionStatus
                    bids={auction.bidsCount ?? 0}
                    closesInSeconds={auction.auctionClosesInSeconds ?? 0}
                  />
                </p>
              </div>

              <Link
                href="/vendors/bidding"
                className="flex h-6 w-[86px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#0A2341] text-[10.5px] font-semibold text-white shadow-[0_0_14px_rgba(120,190,255,0.45)] transition-transform hover:bg-[#12315A] active:scale-95"
              >
                Pick winner
              </Link>
            </div>
          );
        })
      )}
    </div>
  );
}

export default AuctionsAwaitingCard;
