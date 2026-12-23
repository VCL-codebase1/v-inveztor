'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSubmitInvoice } from '@/components/vendor/invoices/SubmitInvoiceContext';
import { AddPrincipalModal } from '@/components/vendor/principals/AddPrincipalModal';
import { useVendorUi } from '@/components/vendor/VendorUi';
import { UnlocksAfterApprovalCard } from '@/components/portal/UnlocksAfterApprovalCard';
import { WhileYouWaitCard } from '@/components/portal/WhileYouWaitCard';
import type { LockedFeatureKey } from '@/lib/vendor-portal/nav';
import { toast } from '@/lib/portal/toast';
import { CHECK_DETAILS } from '@/lib/vendor-portal/mock-data';
import { useVendorPortal } from '@/lib/vendor-portal/store';
import { computeActiveDashboardMetrics, VendorActiveDashboardView } from './active';
import { RecentInvoicesCard } from './RecentInvoicesCard';
import { VendorGetStartedChecklist } from './VendorGetStartedChecklist';
import { VendorStatsBanner } from './VendorStatsBanner';
import { WhatWeAreCheckingCard } from './WhatWeAreCheckingCard';

export function VendorDashboardView() {
  const {
    isVerified,
    doneCount,
    checks,
    onboarding,
    invoices,
    principals,
    portfolio,
    hasSubmittedInvoice,
    completeAction,
  } = useVendorPortal();
  const { openSubmitInvoice } = useSubmitInvoice();

  const metrics = useMemo(
    () => computeActiveDashboardMetrics(invoices, portfolio),
    [invoices, portfolio],
  );

  const router = useRouter();
  const { openLocked, openVerificationStatus } = useVendorUi();
  const [addPrincipalOpen, setAddPrincipalOpen] = useState(false);

  const handleAddPrincipal = () => {
    if (!isVerified) {
      openLocked('principals');
      return;
    }
    setAddPrincipalOpen(true);
  };

  const handleMarkAccountsReviewed = () => {
    if (!isVerified) {
      openLocked('accounts');
      return;
    }
    if (!onboarding.action2Completed) {
      toast.info('Add your first principal before reviewing your accounts.');
      return;
    }
    completeAction('action_3');
    router.push('/vendors/accounts');
  };

  const handleSubmitFirstInvoice = () => {
    if (!isVerified) {
      openLocked('invoices');
      return;
    }
    openSubmitInvoice();
  };

  return (
    <>
      {hasSubmittedInvoice ? (
        <VendorActiveDashboardView
          invoices={invoices}
          portfolio={portfolio}
          onSubmitInvoiceClick={openSubmitInvoice}
        />
      ) : (
        <div className={isVerified ? 'flex flex-col gap-6' : 'flex flex-col gap-[22px]'}>
          <VendorStatsBanner
            isVerified={isVerified}
            metrics={metrics}
            onViewStatusClick={openVerificationStatus}
            onSubmitInvoiceClick={openSubmitInvoice}
          />

          <VendorGetStartedChecklist
            isVerified={isVerified}
            doneCount={doneCount}
            onboarding={onboarding}
            onAddPrincipal={handleAddPrincipal}
            onMarkAccountsReviewed={handleMarkAccountsReviewed}
            onSubmitFirstInvoice={handleSubmitFirstInvoice}
          />

          {!isVerified ? (
            <div className="grid w-full min-w-0 grid-cols-1 items-stretch gap-[18px] pb-6 lg:grid-cols-[minmax(0,2.69fr)_minmax(0,1fr)]">
              <WhatWeAreCheckingCard
                checks={checks}
                checkDetails={CHECK_DETAILS}
                onDetailsClick={openVerificationStatus}
                className="h-full"
              />

              <div className="flex h-full w-full min-w-0 flex-col gap-6">
                <WhileYouWaitCard
                  onUploadMoreDocs={() =>
                    toast.info('Document upload opens once your account is approved')
                  }
                  onSecureAccount={() =>
                    toast.info('Two-factor settings are available under Settings')
                  }
                  className="h-[218.5px] shrink-0"
                />
                <UnlocksAfterApprovalCard
                  onItemClick={(item) =>
                    openLocked(
                      item.id === 'accounts_wallet' ? 'accounts' : (item.id as LockedFeatureKey),
                    )
                  }
                  className="min-h-0 flex-1"
                />
              </div>
            </div>
          ) : (
            <div className="w-full min-w-0 pb-6">
              <RecentInvoicesCard />
            </div>
          )}
        </div>
      )}

      <AddPrincipalModal
        open={addPrincipalOpen}
        existing={principals}
        onClose={() => setAddPrincipalOpen(false)}
      />
    </>
  );
}
