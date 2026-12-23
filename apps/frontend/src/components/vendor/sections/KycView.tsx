'use client';

import { CHECK_DETAILS } from '@/lib/vendor-portal/mock-data';
import { useVendorPortal } from '@/lib/vendor-portal/store';
import type { VerificationCheckStatus, VerificationChecksState } from '@/lib/vendor-portal/types';
import { SectionCard, SectionIntro, StatGrid, StatusPill } from './SectionUi';

const ROWS: { key: keyof VerificationChecksState; label: string; sub: string }[] = [
  { key: 'businessInformation', label: 'Business information', sub: CHECK_DETAILS.businessInfoSub },
  {
    key: 'registrationDocuments',
    label: 'Registration documents',
    sub: CHECK_DETAILS.registrationDocsSub,
  },
  { key: 'taxAndVat', label: 'Tax & VAT', sub: CHECK_DETAILS.taxVatSub },
  { key: 'businessLocation', label: 'Business location', sub: CHECK_DETAILS.locationSub },
  {
    key: 'directorsShareholders',
    label: 'Directors & shareholders',
    sub: CHECK_DETAILS.directorsSub,
  },
  { key: 'contactPersons', label: 'Contact persons', sub: CHECK_DETAILS.contactPersonsSub },
  { key: 'bankAccount', label: 'Bank account', sub: CHECK_DETAILS.bankSub },
  { key: 'guarantors', label: 'Guarantors', sub: CHECK_DETAILS.guarantorsSub },
  { key: 'transactionPin', label: 'Transaction PIN', sub: CHECK_DETAILS.pinSub },
];

const STATUS: Record<
  VerificationCheckStatus,
  { tone: 'green' | 'navy' | 'amber' | 'red'; label: string }
> = {
  verified: { tone: 'green', label: 'Verified' },
  in_review: { tone: 'navy', label: 'In review' },
  action_required: { tone: 'amber', label: 'Action required' },
  rejected: { tone: 'red', label: 'Rejected' },
};

export function KycView() {
  const { checks } = useVendorPortal();
  const statuses = ROWS.map((r) => checks[r.key] ?? 'in_review');
  const verified = statuses.filter((s) => s === 'verified').length;

  return (
    <div className="flex flex-col gap-6 pb-6">
      <StatGrid
        stats={[
          { label: 'Checks verified', value: `${verified}/${ROWS.length}` },
          { label: 'In review', value: String(statuses.filter((s) => s === 'in_review').length) },
          { label: 'Next review', value: 'Sep 2027', hint: 'Annual KYB refresh' },
          { label: 'Risk tier', value: 'Standard' },
        ]}
      />

      <SectionIntro text="What compliance has verified about your business. Use the Preview menu to see other review states." />

      <SectionCard title="Verification checks">
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {ROWS.map((r, i) => (
            <li key={r.key} className="flex items-center justify-between gap-4 px-5 py-3.5">
              <div>
                <p className="text-xs font-bold text-[#0B1526] dark:text-white">{r.label}</p>
                <p className="mt-0.5 text-[11px] text-[#64748B] dark:text-slate-400">{r.sub}</p>
              </div>
              <StatusPill tone={STATUS[statuses[i]!].tone}>{STATUS[statuses[i]!].label}</StatusPill>
            </li>
          ))}
        </ul>
      </SectionCard>
    </div>
  );
}
