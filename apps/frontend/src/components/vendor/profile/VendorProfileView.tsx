'use client';

import { useState, type ReactNode } from 'react';
import { PORTAL_CARD } from '@/components/portal/ui/card';
import { ChangeBankModal } from '@/components/vendor/profile/ChangeBankModal';
import { VENDOR_PROFILE } from '@/lib/vendor-portal/mock-data';
import { useVendorIdentity, useVendorPortal } from '@/lib/vendor-portal/store';
import type { VerificationCheckStatus } from '@/lib/vendor-portal/types';
import { cn } from '@/lib/cn';

/** Heavier lift used by the three summary cards at the top of the page. */
const RAISED_CARD =
  'rounded-[17px] bg-white shadow-[0_4px_7px_rgba(0,0,0,0.24)] ring-1 ring-black/[0.06] dark:bg-slate-900 dark:ring-slate-800';

const PILL_BASE =
  'inline-flex h-[19.5px] items-center gap-[6px] rounded-full px-[12px] text-[11.8px] leading-none font-bold whitespace-nowrap';

function StatusPill({ status }: { status: VerificationCheckStatus }) {
  switch (status) {
    case 'verified':
      return (
        <span className={cn(PILL_BASE, 'bg-[#D8F5DD] text-[#0E8A48]')}>
          <span className="size-[7px] rounded-full bg-[#0E8A48]" />
          Verified
        </span>
      );
    case 'action_required':
      return (
        <span className={cn(PILL_BASE, 'bg-[#FEF3C7] text-[#B45309]')}>
          <span className="size-[7px] rounded-full bg-[#D97706]" />
          Action required
        </span>
      );
    case 'rejected':
      return (
        <span className={cn(PILL_BASE, 'bg-[#FEE2E2] text-[#DC2626]')}>
          <span className="size-[7px] rounded-full bg-[#DC2626]" />
          Rejected
        </span>
      );
    default:
      return (
        <span className={cn(PILL_BASE, 'bg-[#E2EEFA] text-[#0B1526]')}>
          <span className="size-[7px] rounded-full bg-[#0B1526]" />
          In review
        </span>
      );
  }
}

function UserGlyph() {
  return (
    <svg width="31" height="33" viewBox="0 0 31 33" fill="none" aria-hidden>
      <circle cx="15.5" cy="10" r="6.2" stroke="#0D2242" strokeWidth="1.7" />
      <path
        d="M3.5 30c0-6.6 5.4-11 12-11s12 4.4 12 11"
        stroke="#0D2242"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function HeroChip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex h-[22px] items-center rounded-full border border-white/30 bg-white/35 px-[11px] text-[8.5px] leading-none font-normal text-white shadow-[0_0_14px_rgba(40,130,220,0.55)]">
      {children}
    </span>
  );
}

function SectionCard({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn(PORTAL_CARD, 'overflow-hidden', className)}>
      <h2 className="font-grotesk flex h-[48.3px] items-center px-[17.7px] text-[14.17px] leading-5 font-semibold text-[#0B1526] dark:text-white">
        {title}
      </h2>
      <ul>{children}</ul>
    </section>
  );
}

function PersonRow({
  name,
  detail,
  trailing,
  className,
}: {
  name: string;
  detail: string;
  trailing?: ReactNode;
  className?: string;
}) {
  return (
    <li
      className={cn(
        'flex min-h-[57.6px] items-center justify-between gap-4 border-t border-[#EEF0F4] px-[17.7px] dark:border-slate-800',
        className,
      )}
    >
      <div className="min-w-0">
        <p className="truncate font-mono text-[12.7px] leading-4 font-semibold text-[#0B121C] dark:text-white">
          {name}
        </p>
        <p className="mt-[3px] truncate text-[11.15px] leading-[14px] text-[#9AA0AB] dark:text-slate-400">
          {detail}
        </p>
      </div>
      {trailing}
    </li>
  );
}

function Detail({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={className}>
      <dt className="font-mono text-[11px] leading-[14px] text-[#6B7280] dark:text-slate-400">
        {label}
      </dt>
      <dd className="mt-0 text-[14.2px] leading-[19px] font-semibold text-[#0B1526] dark:text-white">
        {value}
      </dd>
    </div>
  );
}

export function VendorProfileView() {
  const { vendorName } = useVendorIdentity();
  const { checks, isVerified } = useVendorPortal();
  const [bankOpen, setBankOpen] = useState(false);
  const p = VENDOR_PROFILE;

  return (
    <div className="flex flex-col gap-[23px]">
      <section className="relative flex h-auto min-h-[133px] w-full items-center justify-between overflow-hidden rounded-[20px] bg-[#0D2142] px-[27px] py-6 text-white lg:py-0">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle 120px at calc(100% - 80px) 50%, rgba(12,76,122,1) 0%, rgba(12,76,122,0) 100%)',
          }}
        />
        <div className="relative min-w-0">
          <h2 className="font-grotesk relative top-[2.7px] text-[27.8px] leading-[34px] font-bold tracking-[-0.02em]">
            Your business profile
          </h2>
          <p className="font-jakarta relative top-[4px] mt-[2px] text-[13.2px] leading-5 text-white/95">
            Verified details that principals and financiers rely on before they trade with you.
          </p>
          <div className="mt-[7px] flex flex-wrap gap-[10px]">
            <HeroChip>{isVerified ? 'Verified' : 'In review'}</HeroChip>
            <HeroChip>{p.guarantors.length} guarantors on file</HeroChip>
          </div>
        </div>
        <div className="relative hidden size-[76px] shrink-0 items-center justify-center rounded-[18px] border border-white/55 bg-white/50 shadow-[0_0_30px_rgba(40,130,220,0.65)] sm:flex">
          <UserGlyph />
        </div>
      </section>

      <div className="-mt-[1.4px] grid grid-cols-1 gap-[22px] md:grid-cols-2 md:gap-[49px]">
        <section
          className={cn(
            RAISED_CARD,
            'border-t-[6px] border-t-[#0D2142] px-[38px] pt-[13.3px] pb-[17.7px]',
          )}
        >
          <p className="font-jakarta text-[14.75px] leading-5 font-medium text-[#6B6B6B] dark:text-slate-400">
            Verification
          </p>
          <div className="mt-[4px]">
            <StatusPill status={isVerified ? 'verified' : 'in_review'} />
          </div>
          <p className="font-jakarta mt-[5px] text-[14.75px] leading-5 font-medium text-[#6B6B6B] dark:text-slate-400">
            {isVerified ? `Approved ${p.approvedOn}` : 'Account still in review'}
          </p>
        </section>
        <section
          className={cn(
            RAISED_CARD,
            'border-t-[6px] border-t-[#0D2142] px-[38px] pt-[13.3px] pb-[17.7px]',
          )}
        >
          <p className="font-jakarta text-[14.75px] leading-5 font-medium text-[#6B6B6B] dark:text-slate-400">
            Account status
          </p>
          <p className="font-grotesk mt-[2px] text-[23.5px] leading-[27px] font-bold text-[#0D2142] dark:text-white">
            {isVerified ? 'Active' : 'Not active'}
          </p>
          <p className="font-jakarta text-[14.75px] leading-5 font-medium text-[#6B6B6B] dark:text-slate-400">
            {isVerified ? `Approved ${p.approvedOn}` : 'Not approved'}
          </p>
        </section>
      </div>

      <section
        className={cn(RAISED_CARD, '-mt-[1.4px] px-[23.3px] pt-[56px] pb-[23.8px]')}
        aria-label={`${vendorName} details`}
      >
        <dl className="grid grid-cols-2 gap-x-[52px] gap-y-[18px] md:grid-cols-3 lg:grid-cols-5">
          <Detail label="Legal Name" value={vendorName} />
          <Detail label="Industry" value={p.industry} />
          <Detail label="CAC number" value={p.cacNumber} />
          <Detail label="TIN" value={p.tin} />
          <Detail label="Address" value={p.address} className="max-w-[150px]" />
          <Detail label="Email" value={p.email} />
        </dl>
      </section>

      <SectionCard title="Directors, shareholders & representative">
        {p.people.map((person) => (
          <PersonRow key={person.name} name={person.name} detail={person.detail} />
        ))}
      </SectionCard>

      <SectionCard title="Bank account">
        <PersonRow
          className="min-h-[65.3px]"
          name={`${p.bank.bankName} \u00b7 ${p.bank.accountName}`}
          detail={`${p.bank.maskedNumber} \u00b7 ${p.bank.kind}`}
          trailing={
            <button
              type="button"
              onClick={() => setBankOpen(true)}
              className="h-[38px] shrink-0 cursor-pointer rounded-[13px] shadow-[0_6px_16px_rgba(110,180,250,0.45)] bg-[#0D2142] px-[19px] text-[13px] font-bold whitespace-nowrap text-white transition-all hover:opacity-95 active:scale-[0.98]"
            >
              Request Change
            </button>
          }
        />
      </SectionCard>

      <SectionCard title="Guarantors">
        {p.guarantors.map((g) => (
          <PersonRow
            key={g.name}
            className="min-h-[58.2px]"
            name={g.name}
            detail={g.detail}
            trailing={<StatusPill status={checks.guarantors} />}
          />
        ))}
      </SectionCard>

      <ChangeBankModal open={bankOpen} onClose={() => setBankOpen(false)} />
    </div>
  );
}
