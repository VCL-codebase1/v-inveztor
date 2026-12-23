'use client';

import React from 'react';
import { useVendorPortal } from '@/lib/vendor-portal/store';
import { cn } from '@/lib/cn';
import { ActiveDashboardMetrics, formatNaira, formatCompactNaira } from './active/types';

export interface VendorStatsBannerProps {
  isVerified: boolean;
  isLoading?: boolean;
  canSubmitInvoice?: boolean;
  metrics?: ActiveDashboardMetrics;
  /** Week-over-week change shown under the outstanding amount. */
  weeklyChangePercent?: number;
  onViewStatusClick?: () => void;
  onSubmitInvoiceClick?: () => void;
}

const HERO_BUTTON =
  'h-[41px] shrink-0 rounded-xl px-5 text-[13px] font-bold whitespace-nowrap transition-all';

export function VendorStatsBanner({
  isVerified = false,
  isLoading = false,
  canSubmitInvoice,
  metrics,
  weeklyChangePercent = 0,
  onViewStatusClick,
  onSubmitInvoiceClick,
}: VendorStatsBannerProps) {
  const { onboarding } = useVendorPortal();
  const isAction2Done = onboarding.action2Completed;
  const isAction3Done = onboarding.action3Completed;
  const isSubmitInvoiceEnabled = canSubmitInvoice ?? (isVerified && isAction2Done && isAction3Done);

  const outstandingFinancing = metrics?.outstandingFinancing ?? 0;
  const pendingCount = metrics?.pendingConfirmationCount ?? 0;
  const liveAuctionsCount = metrics?.liveAuctionsCount ?? 0;
  const totalFinancedYtd = metrics?.totalFinancedYtd ?? 0;
  const invoicesFundedCount = metrics?.invoicesFundedCount ?? 0;

  const stats = [
    { value: isVerified ? String(pendingCount) : '-', label: 'Pending confirmation' },
    { value: isVerified ? String(liveAuctionsCount) : '-', label: 'Live auctions' },
    {
      value: isVerified ? formatCompactNaira(totalFinancedYtd) : '₦-',
      label: 'Total financed YTD',
    },
    { value: isVerified ? String(invoicesFundedCount) : '-', label: 'Invoices funded' },
  ];

  const submitBtn = isVerified ? (
    <button
      type="button"
      disabled={!isSubmitInvoiceEnabled}
      onClick={isSubmitInvoiceEnabled ? onSubmitInvoiceClick : undefined}
      className={cn(
        HERO_BUTTON,
        'w-full sm:w-auto',
        isSubmitInvoiceEnabled
          ? 'cursor-pointer bg-white text-[#0D2242] shadow-[0_0_22px_rgba(120,190,255,0.35)] hover:bg-slate-50 active:scale-[0.98]'
          : 'cursor-not-allowed bg-[linear-gradient(100deg,#FFFFFF_0%,#DCEBFA_100%)] text-[#A0AFC2] shadow-[0_0_22px_rgba(120,190,255,0.35)] select-none',
      )}
    >
      + Submit invoice
    </button>
  ) : (
    <button
      type="button"
      onClick={onViewStatusClick}
      className={cn(
        HERO_BUTTON,
        'w-full cursor-pointer bg-white text-[#0D2242] shadow-[0_0_22px_rgba(120,190,255,0.35)] hover:bg-slate-50 active:scale-[0.98] sm:w-[167px] sm:px-0',
      )}
    >
      View verification status
    </button>
  );

  return (
    <section
      aria-label={isVerified ? 'Financing summary' : 'Verification status'}
      className="bg-portal-hero relative w-full rounded-2xl px-5 py-5 text-white sm:px-[27px] sm:py-6 lg:h-[184px] lg:py-0"
    >
      <div className="min-w-0 lg:absolute lg:top-6 lg:left-[27px]">
        <p className="text-[11px] leading-4 font-normal text-[#DDEDFF]">
          {isLoading && !isVerified
            ? 'Loading...'
            : isVerified
              ? 'Outstanding financing'
              : 'Verification'}
        </p>

        {isVerified ? (
          <>
            <h2 className="font-grotesk mt-[7px] text-[38px] leading-[38px] font-bold tracking-[-0.02em] text-white">
              {formatNaira(outstandingFinancing)}
            </h2>
            <p className="mt-[7px] flex items-center gap-1 text-[11px] leading-4 font-normal text-[#4ADE9E]">
              <span aria-hidden="true">↑</span>
              <span>{weeklyChangePercent}% from last week</span>
            </p>
          </>
        ) : (
          <>
            <h2 className="font-grotesk mt-[7px] text-[28px] leading-[34px] font-bold tracking-[-0.02em] text-white sm:text-[38px] sm:leading-[38px]">
              Your documents are under review
            </h2>
            <p className="mt-[7px] max-w-[42rem] text-[11px] leading-4 text-white/90">
              We will email and SMS you the moment there is an update. Nothing is needed from you
              right now.
            </p>
          </>
        )}
      </div>

      <dl className="mt-5 flex flex-wrap gap-y-4 lg:absolute lg:bottom-6 lg:left-[27px] lg:mt-0 lg:flex-nowrap">
        {stats.map((stat, i) => (
          <div
            key={stat.label}
            className={cn(
              'flex w-1/2 flex-col pr-6 sm:w-auto',
              i > 0 && 'sm:border-l sm:border-white/20 sm:pl-6',
            )}
          >
            <dd className="font-mono text-[14.5px] leading-[18px] font-medium text-white">
              {stat.value}
            </dd>
            <dt className="text-[10.5px] leading-[14px] font-normal text-white/85">{stat.label}</dt>
          </div>
        ))}
      </dl>

      <div
        className={cn(
          'mt-5 lg:absolute lg:bottom-6 lg:mt-0',
          isVerified ? 'lg:right-[43px]' : 'lg:right-[26px]',
        )}
      >
        {submitBtn}
      </div>
    </section>
  );
}

export default VendorStatsBanner;
