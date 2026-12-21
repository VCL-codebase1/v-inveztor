"use client";

import React from "react";
import Link from "next/link";
import type { InvoiceItem } from "@/lib/vendor-portal/types";
import { formatNaira } from "./types";

interface AuctionsAwaitingCardProps {
  invoices: InvoiceItem[];
}

export function AuctionsAwaitingCard({ invoices }: AuctionsAwaitingCardProps) {
  // Filter for invoices in live_auction status
  const auctions = invoices.filter((inv) => inv.status === "live_auction");

  return (
    <div className="w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs">
      <h3 className="text-sm sm:text-base font-bold text-[#0B1526] dark:text-white pb-3">
        Auctions awaiting your decision
      </h3>

      {auctions.length === 0 ? (
        <div className="py-7 flex flex-col items-center justify-center text-center">
          <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400">
            No auctions awaiting your decision yet
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {auctions.map((auction) => {
            const amount = parseFloat(auction.amountInNaira || "0") || 0;
            return (
              <div
                key={auction.id}
                className="py-3 sm:py-3.5 flex items-center justify-between gap-3 first:pt-1 last:pb-1"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs sm:text-sm font-bold font-mono text-[#0B1526] dark:text-white truncate">
                    {auction.invoiceNumber} · {formatNaira(amount)}
                  </p>
                  <p className="text-[11px] sm:text-xs text-[#64748B] dark:text-slate-400">
                    Bidding live · Awaiting winner selection
                  </p>
                </div>

                <Link
                  href="/vendors/bidding"
                  className="bg-[#0D2242] hover:bg-[#16305C] text-white text-xs font-bold px-4 py-2 rounded-xl shadow-xs transition-all active:scale-95 cursor-pointer shrink-0"
                >
                  Pick winner
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default AuctionsAwaitingCard;

