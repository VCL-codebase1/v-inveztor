'use client';

import React from 'react';
import type { OnboardingState } from '@/lib/vendor-portal/types';
import { SliderProgressBar } from '@/components/portal/SliderProgressBar';
import { ChecklistActionItem } from '@/components/portal/ChecklistActionItem';

export interface VendorGetStartedChecklistProps {
  isVerified: boolean;
  isLoading?: boolean;
  doneCount: number;
  onboarding: OnboardingState;
  onAddPrincipal?: () => void;
  onMarkAccountsReviewed?: () => void;
  onSubmitFirstInvoice?: () => void;
}

export function VendorGetStartedChecklist({
  isVerified = false,
  isLoading = false,
  doneCount = 1,
  onboarding,
  onAddPrincipal,
  onMarkAccountsReviewed,
  onSubmitFirstInvoice,
}: VendorGetStartedChecklistProps) {
  const isAction2Done =
    onboarding.action2Completed || onboarding.completedActions.includes('action_2');
  const isAction3Done =
    onboarding.action3Completed || onboarding.completedActions.includes('action_3');
  const isAction4Done =
    onboarding.action4Completed || onboarding.completedActions.includes('action_4');

  const canSubmitInvoice = isVerified && isAction2Done && isAction3Done;

  return (
    <section
      aria-label="Get started"
      className="w-full rounded-2xl border border-[#EEF1F7] bg-white shadow-[0_1px_3px_rgba(13,34,66,0.05)] dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex h-12 items-center gap-5 px-[18px]">
        <h3 className="font-grotesk text-[14px] leading-5 font-bold text-[#0B1526] dark:text-white">
          Get started
        </h3>
        <span className="text-[11px] leading-4 text-[#A1A5A8] dark:text-slate-400">
          {doneCount} of 4 done
        </span>
      </div>

      <div className="relative">
        <SliderProgressBar
          currentStep={doneCount}
          totalSteps={4}
          className="absolute top-0 left-0 z-10"
        />

        <ChecklistActionItem
          title={isVerified ? 'Account verified' : 'Account under review'}
          subtitle={
            isVerified
              ? 'Business, directors, bank and guarantors approved'
              : 'Business info , directors, shareholders, bank and guarantors are under review'
          }
          state={isVerified ? 'done' : 'in_review'}
          isLoading={isLoading && !isVerified}
        />

        <ChecklistActionItem
          hasTopBorder
          title={onboarding.action2Completed ? 'First principal added' : 'Add your first principal'}
          subtitle="Must be an approved, blue-chip buyer you've traded with at least 3 times"
          state={isAction2Done ? 'done' : 'pending'}
          actionLabel={isAction2Done ? undefined : '+ Add principal'}
          actionVariant={isVerified ? 'primary' : 'faded'}
          onActionClick={onAddPrincipal}
        />

        <ChecklistActionItem
          hasTopBorder
          title="Review your accounts & wallet"
          subtitle="Principal, Master and Operational accounts are ready"
          state={isAction3Done ? 'done' : 'pending'}
          actionLabel={isAction3Done ? undefined : isAction2Done ? 'Review' : 'Mark reviewed'}
          actionVariant={!isVerified ? 'faded' : isAction2Done ? 'primary' : 'secondary'}
          onActionClick={onMarkAccountsReviewed}
        />

        <ChecklistActionItem
          hasTopBorder
          title="Submit your first invoice"
          subtitle="Unlocks once a principal is added"
          state={isAction4Done ? 'done' : 'pending'}
          actionLabel={
            isAction4Done ? undefined : canSubmitInvoice ? '+Submit invoice' : 'Submit invoice'
          }
          actionVariant={canSubmitInvoice ? 'primary' : 'faded'}
          onActionClick={onSubmitFirstInvoice}
        />
      </div>
    </section>
  );
}

export default VendorGetStartedChecklist;
