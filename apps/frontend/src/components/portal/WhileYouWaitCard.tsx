'use client';

import React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/cn';

export interface WhileYouWaitCardProps {
  profileHref?: string;
  onReviewProfile?: () => void;
  onUploadMoreDocs?: () => void;
  onSecureAccount?: () => void;
  className?: string;
}

const ROW =
  'flex min-h-[56px] flex-1 flex-col justify-center border-t border-[#EEF0F4] px-[17.6px] text-left transition-colors hover:bg-[#F8FAFD] dark:border-slate-800 dark:hover:bg-slate-800/40';

function RowText({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <>
      <span className="text-[12.5px] leading-4 font-semibold text-[#0B1526] dark:text-white">
        {title}
      </span>
      <span className="mt-[2px] text-[11.2px] leading-[14px] text-[#9AA0AB] dark:text-slate-400">
        {subtitle}
      </span>
    </>
  );
}

export function WhileYouWaitCard({
  profileHref = '/vendors/profile',
  onReviewProfile,
  onUploadMoreDocs,
  onSecureAccount,
  className = '',
}: WhileYouWaitCardProps) {
  return (
    <div
      className={cn(
        'flex w-full flex-col overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgba(13,34,66,0.04)] ring-1 ring-[#E6EAF2] dark:bg-slate-900 dark:ring-slate-800',
        className,
      )}
    >
      <div className="flex h-[48.8px] shrink-0 items-center px-[17.6px]">
        <h3 className="font-grotesk text-[14.5px] leading-5 font-semibold text-[#0B1526] dark:text-white">
          While you wait
        </h3>
      </div>

      <Link href={profileHref} onClick={onReviewProfile} className={ROW}>
        <RowText title="Review your profile" subtitle="Check the details you submitted" />
      </Link>
      <button type="button" onClick={onUploadMoreDocs} className={ROW}>
        <RowText title="Upload more documents" subtitle="Optional: CAC annual returns" />
      </button>
      <button type="button" onClick={onSecureAccount} className={ROW}>
        <RowText title="Secure your account" subtitle="Two-factor sign-in and alerts" />
      </button>
    </div>
  );
}
