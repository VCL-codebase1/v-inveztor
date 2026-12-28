'use client';

import { useState } from 'react';
import { Modal } from '@/components/portal/ui/Modal';
import { PORTAL_CARD, PORTAL_CARD_TITLE } from '@/components/portal/ui/card';
import { toast } from '@/lib/portal/toast';
import { KYC_CHECKLIST_ITEMS } from '@/lib/principal-portal/mock-data';
import { usePrincipalPortal } from '@/lib/principal-portal/store';
import { cn } from '@/lib/cn';
import { PrincipalHeroBanner, StatusPill } from './PrincipalUi';

export function PrincipalKycView() {
  const { profile } = usePrincipalPortal();
  const [changeOpen, setChangeOpen] = useState(false);
  const [reason, setReason] = useState('');

  const handleRequestChange = () => {
    if (!reason.trim()) {
      toast.error('Please describe the KYC detail you want to update.');
      return;
    }
    toast.success('Change request submitted to compliance');
    setReason('');
    setChangeOpen(false);
  };

  return (
    <div className="animate-smart-ease-out space-y-5">
      <PrincipalHeroBanner
        title="KYC & verification"
        subtitle="Everything compliance checks before your company can be a principal."
        pills={['Verified', `${KYC_CHECKLIST_ITEMS.length} items`]}
        icon={
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            <path d="m9 12 2 2 4-4" />
          </svg>
        }
      />

      <div className={cn(PORTAL_CARD, 'border-t-2 border-t-[#0D2242] p-5')}>
        <p className="text-[11.5px] font-medium text-[#64748B] dark:text-slate-400">
          Verification status
        </p>
        <div className="mt-2">
          <StatusPill label="Verified" tone="green" />
        </div>
        <p className="mt-2.5 text-xs text-[#64748B] dark:text-slate-400">
          {profile.verificationDate}
        </p>
      </div>

      <section className={cn(PORTAL_CARD, 'overflow-hidden')}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h3 className={PORTAL_CARD_TITLE}>Verification checklist</h3>
          <button
            type="button"
            onClick={() => setChangeOpen(true)}
            className="cursor-pointer rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0B1526] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            Request a change
          </button>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {KYC_CHECKLIST_ITEMS.map((item) => (
            <div
              key={item.title}
              className="flex items-center justify-between gap-4 px-5 py-3.5"
            >
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-[#0B1526] dark:text-white">
                  {item.title}
                </p>
                <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                  {item.subtitle}
                </p>
              </div>
              <StatusPill label="Verified" tone="green" />
            </div>
          ))}
        </div>
      </section>

      <Modal
        open={changeOpen}
        onClose={() => setChangeOpen(false)}
        title="Request a KYC change"
      >
        <div className="space-y-4">
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Compliance will review your update within 1–2 business days.
          </p>
          <label className="block text-xs font-semibold text-[#0B1526] dark:text-white">
            What needs to be updated?
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Updated authorised signatory or registered operational address"
              className="mt-1.5 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0B1526] outline-none focus:border-portal-navy dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setChangeOpen(false)}
              className="cursor-pointer rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#475569]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleRequestChange}
              className="cursor-pointer rounded-xl bg-portal-navy px-4 py-2 text-xs font-bold text-white"
            >
              Submit request
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
