"use client";

import React from "react";
import type { OnboardingState } from "@/lib/vendor-portal/types";
import { SliderProgressBar } from "@/components/portal/SliderProgressBar";
import { ChecklistActionItem } from "@/components/portal/ChecklistActionItem";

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
    onboarding.action2Completed ||
    onboarding.completedActions.includes("action_2");
  const isAction3Done =
    onboarding.action3Completed ||
    onboarding.completedActions.includes("action_3");
  const isAction4Done =
    onboarding.action4Completed ||
    onboarding.completedActions.includes("action_4");

  const canSubmitInvoice = isVerified && isAction2Done && isAction3Done;

  return (
    <div className="w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
      {/* Top Header Row */}
      <div className="flex items-center justify-start gap-5 p-3">
        <h3 className="text-xs font-bold font-jakarta tracking-wide leading-6 text-[#0B1526] dark:text-white">
          Get started
        </h3>
        <span className="text-xs relative -bottom-px font-semibold text-[#64748B] dark:text-slate-400">
          {doneCount} of 4 done
        </span>
      </div>

      {/* Reusable Slider Progress Bar with document icon marker */}
      <SliderProgressBar
        currentStep={doneCount}
        totalSteps={4}
        className="my-0"
      />

      {/* Action Items List */}
      <div>
        <ChecklistActionItem
          title={isVerified ? "Account verified" : "Account under review"}
          subtitle={
            isVerified
              ? "Business, directors, bank and guarantors approved"
              : "Business info , directors, shareholders, bank and guarantors are under review"
          }
          isDone={isVerified}
          isUnlocked={true}
          isLoading={isLoading && !isVerified}
          doneLabel="Approved"
          hideDoneLabelOnMobile={true}
          inReviewBadge={!isVerified}
        />

        <ChecklistActionItem
          hasTopBorder
          title="Add your first principal"
          subtitle="Must be an approved, blue-chip buyer you've traded with at least 3 times"
          isDone={isAction2Done}
          isUnlocked={isVerified}
          doneLabel="Added"
          actionButtonLabel="+ Add principal"
          actionButtonEnabled={isVerified}
          onActionClick={onAddPrincipal}
        />

        <ChecklistActionItem
          hasTopBorder
          title="Review your accounts & wallet"
          subtitle="Principal, Master and Operational accounts are ready"
          isDone={isAction3Done}
          isUnlocked={isVerified}
          doneLabel="Reviewed"
          actionButtonLabel="Mark reviewed"
          actionButtonEnabled={isAction2Done}
          onActionClick={onMarkAccountsReviewed}
        />

        <ChecklistActionItem
          hasTopBorder
          title="Submit your first invoice"
          subtitle="Unlocks once a principal is added"
          isDone={isAction4Done}
          isUnlocked={canSubmitInvoice}
          doneLabel="Submitted"
          actionButtonLabel="Submit invoice"
          actionButtonEnabled={canSubmitInvoice}
          onActionClick={onSubmitFirstInvoice}
        />
      </div>
    </div>
  );
}

export default VendorGetStartedChecklist;
