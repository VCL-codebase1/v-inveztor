"use client";

import React, { useMemo } from "react";
import type { InvoiceItem } from "@/lib/vendor-portal/types";
import { computeActiveDashboardMetrics } from "./types";
import { VendorStatsBanner } from "../VendorStatsBanner";
import { FinancingLineChartCard } from "./FinancingLineChartCard";
import { InvoiceMixDonutCard } from "./InvoiceMixDonutCard";
import { AuctionsAwaitingCard } from "./AuctionsAwaitingCard";
import { ActiveRecentInvoicesCard } from "./ActiveRecentInvoicesCard";
import { RequiredActionsCard } from "./RequiredActionsCard";
import { UpcomingMaturitiesCard } from "./UpcomingMaturitiesCard";

interface VendorActiveDashboardViewProps {
  invoices: InvoiceItem[];
  onSubmitInvoiceClick: () => void;
}

export function VendorActiveDashboardView({
  invoices,
  onSubmitInvoiceClick,
}: VendorActiveDashboardViewProps) {
  const metrics = useMemo(
    () => computeActiveDashboardMetrics(invoices),
    [invoices],
  );

  return (
    <div className="w-full space-y-6 pb-8">
      {/* 1. Dynamic Hero Banner using the shared VendorStatsBanner */}
      <VendorStatsBanner
        isVerified={true}
        metrics={metrics}
        onSubmitInvoiceClick={onSubmitInvoiceClick}
      />

      {/* 2. Charts Row (Aligned 8-col / 4-col split) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 min-w-0">
          <FinancingLineChartCard
            outstandingAmount={metrics.outstandingFinancing}
          />
        </div>
        <div className="lg:col-span-4 min-w-0">
          <InvoiceMixDonutCard metrics={metrics} />
        </div>
      </div>

      {/* 3. Bottom Grid (Left: Auctions & Recent Invoices; Right: Required Actions & Upcoming Maturities) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-6 min-w-0">
          <AuctionsAwaitingCard invoices={invoices} />
          <ActiveRecentInvoicesCard invoices={invoices} />
        </div>

        {/* Right Column (4 cols) */}
        <div className="lg:col-span-4 flex flex-col gap-6 min-w-0">
          <RequiredActionsCard invoices={invoices} />
          <UpcomingMaturitiesCard invoices={invoices} />
        </div>
      </div>
    </div>
  );
}

export default VendorActiveDashboardView;
