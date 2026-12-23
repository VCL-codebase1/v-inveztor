'use client';

import React from 'react';
import type { VerificationChecksState, VerificationCheckStatus } from '@/lib/vendor-portal/types';

export interface WhatWeAreCheckingCardProps {
  checks: VerificationChecksState;
  checkDetails: {
    businessInfoSub: string;
    registrationDocsSub: string;
    taxVatSub: string;
    locationSub: string;
    directorsSub: string;
    contactPersonsSub: string;
    bankSub: string;
    guarantorsSub: string;
    pinSub: string;
  };
  isLoading?: boolean;
  onDetailsClick?: () => void;
  className?: string;
}

export function WhatWeAreCheckingCard({
  checks,
  checkDetails,
  isLoading = false,
  onDetailsClick,
  className = '',
}: WhatWeAreCheckingCardProps) {
  const items: Array<{
    key: keyof VerificationChecksState;
    title: string;
    subtitle: string;
    status: VerificationCheckStatus;
  }> = [
    {
      key: 'businessInformation',
      title: 'Business information',
      subtitle: checkDetails.businessInfoSub,
      status: checks.businessInformation,
    },
    {
      key: 'registrationDocuments',
      title: 'Registration documents',
      subtitle: checkDetails.registrationDocsSub,
      status: checks.registrationDocuments,
    },
    {
      key: 'taxAndVat',
      title: 'Tax and VAT',
      subtitle: checkDetails.taxVatSub,
      status: checks.taxAndVat,
    },
    {
      key: 'businessLocation',
      title: 'Business location',
      subtitle: checkDetails.locationSub,
      status: checks.businessLocation,
    },
    {
      key: 'directorsShareholders',
      title: 'Directors & shareholders',
      subtitle: checkDetails.directorsSub,
      status: checks.directorsShareholders,
    },
    {
      key: 'contactPersons',
      title: 'Contact persons',
      subtitle: checkDetails.contactPersonsSub,
      status: checks.contactPersons,
    },
    {
      key: 'bankAccount',
      title: 'Bank account',
      subtitle: checkDetails.bankSub,
      status: checks.bankAccount,
    },
    {
      key: 'guarantors',
      title: 'Guarantors',
      subtitle: checkDetails.guarantorsSub,
      status: checks.guarantors,
    },
    {
      key: 'transactionPin',
      title: 'Transaction PIN',
      subtitle: checkDetails.pinSub,
      status: checks.transactionPin,
    },
  ];

  const renderStatusPill = (status: VerificationCheckStatus) => {
    const base =
      'inline-flex h-5 items-center gap-1.5 rounded-full px-3 text-[10.5px] leading-none font-semibold whitespace-nowrap';
    switch (status) {
      case 'verified':
        return (
          <span className={`${base} bg-[#D8F5DD] text-[#0E8A48]`}>
            <span className="size-[5px] rounded-full bg-[#0E8A48]" />
            Verified
          </span>
        );
      case 'action_required':
        return (
          <span className={`${base} bg-[#FEF3C7] text-[#B45309]`}>
            <span className="size-[5px] rounded-full bg-[#D97706]" />
            Action required
          </span>
        );
      case 'rejected':
        return (
          <span className={`${base} bg-[#FEE2E2] text-[#DC2626]`}>
            <span className="size-[5px] rounded-full bg-[#DC2626]" />
            Rejected
          </span>
        );
      case 'in_review':
      default:
        return (
          <span className={`${base} bg-[#E2EEFA] text-[#0F56A3]`}>
            <span className="size-[5px] rounded-full bg-[#0F56A3]" />
            In review
          </span>
        );
    }
  };

  return (
    <div
      id="what-we-are-checking"
      className={`flex w-full flex-col rounded-2xl bg-white shadow-[0_1px_2px_rgba(13,34,66,0.04)] ring-1 ring-[#E6EAF2] dark:bg-slate-900 dark:ring-slate-800 ${className}`}
    >
      <div className="flex h-[55.6px] shrink-0 items-center justify-between px-[17.6px]">
        <h3 className="font-grotesk text-[16px] leading-5 font-semibold text-[#0B1526] dark:text-white">
          What we are checking
        </h3>
        <button
          type="button"
          onClick={onDetailsClick}
          className="flex cursor-pointer items-center gap-2 pr-0.5 text-[13px] leading-5 font-medium text-[#0F56A3] hover:underline"
        >
          Details
          <svg width="15" height="12" viewBox="0 0 15 12" fill="none" aria-hidden>
            <path
              d="M1 6h12M8.5 1.5 13 6l-4.5 4.5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      <ul className="flex flex-1 flex-col">
        {items.map((item) => (
          <li
            key={item.key}
            className="flex min-h-[57.6px] flex-1 items-center justify-between gap-4 border-t border-[#EEF0F4] px-[17.6px] pr-[19px] dark:border-slate-800"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate font-mono text-[12px] leading-4 font-semibold text-[#0B121C] dark:text-white">
                {item.title}
              </p>
              {isLoading ? (
                <div className="mt-1 h-3 w-44 max-w-[80%] animate-pulse rounded bg-slate-200/80 dark:bg-slate-800" />
              ) : (
                <p className="mt-[3px] truncate text-[11px] leading-[14px] text-[#9AA0AB] dark:text-slate-400">
                  {item.subtitle}
                </p>
              )}
            </div>
            <div className="shrink-0">{renderStatusPill(item.status)}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default WhatWeAreCheckingCard;
