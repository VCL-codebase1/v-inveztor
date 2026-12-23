'use client';

import React, { useMemo } from 'react';
import type { InvoiceItem, PortfolioSnapshot } from '@/lib/vendor-portal/types';
import { computeActiveDashboardMetrics } from './types';
import { VendorStatsBanner } from '../VendorStatsBanner';
import { FinancingLineChartCard } from './FinancingLineChartCard';
import { InvoiceMixDonutCard } from './InvoiceMixDonutCard';
import { AuctionsAwaitingCard } from './AuctionsAwaitingCard';
import { ActiveRecentInvoicesCard } from './ActiveRecentInvoicesCard';
import { OverdueBanner } from './OverdueBanner';
import { RequiredActionsCard } from './RequiredActionsCard';
import { UpcomingMaturitiesCard } from './UpcomingMaturitiesCard';

interface VendorActiveDashboardViewProps {
  invoices: InvoiceItem[];
  portfolio?: PortfolioSnapshot;
  onSubmitInvoiceClick: () => void;
}

export function VendorActiveDashboardView({
  invoices,
  portfolio,
  onSubmitInvoiceClick,
}: VendorActiveDashboardViewProps) {
  const metrics = useMemo(
    () => computeActiveDashboardMetrics(invoices, portfolio),
    [invoices, portfolio],
  );

  return (
    <div className="flex w-full flex-col gap-6 pb-6">
      <VendorStatsBanner
        isVerified
        metrics={metrics}
        weeklyChangePercent={metrics.weeklyChangePercent}
        onSubmitInvoiceClick={onSubmitInvoiceClick}
      />

      {portfolio?.overdue && <OverdueBanner overdue={portfolio.overdue} />}

      <div className="grid grid-cols-1 gap-[19.5px] lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <FinancingLineChartCard outstandingAmount={metrics.outstandingFinancing} />
        <InvoiceMixDonutCard metrics={metrics} />
      </div>

      <div className="grid grid-cols-1 items-start gap-[18.3px] lg:grid-cols-[minmax(0,2.69fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-[19px]">
          <AuctionsAwaitingCard invoices={invoices} />
          <ActiveRecentInvoicesCard invoices={invoices} />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <RequiredActionsCard invoices={invoices} />
          <UpcomingMaturitiesCard invoices={invoices} />
        </div>
      </div>
    </div>
  );
}

export default VendorActiveDashboardView;
