"use client";

import { useMemo, useState } from "react";
import { useSubmitInvoice } from "@/components/vendor/invoices/SubmitInvoiceContext";
import { AddPrincipalModal } from "@/components/vendor/principals/AddPrincipalModal";
import { UnlocksAfterApprovalCard } from "@/components/portal/UnlocksAfterApprovalCard";
import { WhileYouWaitCard } from "@/components/portal/WhileYouWaitCard";
import { toast } from "@/lib/portal/toast";
import { CHECK_DETAILS } from "@/lib/vendor-portal/mock-data";
import { useVendorPortal } from "@/lib/vendor-portal/store";
import { computeActiveDashboardMetrics, VendorActiveDashboardView } from "./active";
import { ComplianceBreakdownModal } from "./VendorDashboardModals";
import { RecentInvoicesCard } from "./RecentInvoicesCard";
import { VendorGetStartedChecklist } from "./VendorGetStartedChecklist";
import { VendorStatsBanner } from "./VendorStatsBanner";
import { WhatWeAreCheckingCard } from "./WhatWeAreCheckingCard";

export function VendorDashboardView() {
  const {
    isVerified,
    doneCount,
    checks,
    onboarding,
    invoices,
    principals,
    hasSubmittedInvoice,
    completeAction,
  } = useVendorPortal();
  const { openSubmitInvoice } = useSubmitInvoice();

  const metrics = useMemo(() => computeActiveDashboardMetrics(invoices), [invoices]);

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [addPrincipalOpen, setAddPrincipalOpen] = useState(false);

  const handleAddPrincipal = () => {
    if (!isVerified) {
      toast.info("Your account review must be approved by compliance before adding principals.");
      return;
    }
    setAddPrincipalOpen(true);
  };

  const handleMarkAccountsReviewed = () => {
    if (!isVerified) {
      toast.error("Account review must be approved by compliance before reviewing accounts.");
      return;
    }
    completeAction("action_3");
    toast.success("Accounts & Wallet marked as reviewed! Step 3 marked complete.");
  };

  return (
    <>
      {hasSubmittedInvoice ? (
        <VendorActiveDashboardView invoices={invoices} onSubmitInvoiceClick={openSubmitInvoice} />
      ) : (
        <>
          <VendorStatsBanner
            isVerified={isVerified}
            metrics={metrics}
            onViewStatusClick={() => setDetailsOpen(true)}
            onSubmitInvoiceClick={openSubmitInvoice}
          />

          <VendorGetStartedChecklist
            isVerified={isVerified}
            doneCount={doneCount}
            onboarding={onboarding}
            onAddPrincipal={handleAddPrincipal}
            onMarkAccountsReviewed={handleMarkAccountsReviewed}
            onSubmitFirstInvoice={openSubmitInvoice}
          />

          {!isVerified ? (
            <div className="grid w-full min-w-0 grid-cols-1 items-stretch gap-6 pb-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
              <div className="flex h-full w-full min-w-0 flex-col">
                <WhatWeAreCheckingCard
                  checks={checks}
                  checkDetails={CHECK_DETAILS}
                  onDetailsClick={() => setDetailsOpen(true)}
                  className="h-full"
                />
              </div>

              <div className="flex h-full w-full min-w-0 flex-col justify-between gap-6">
                <WhileYouWaitCard
                  onUploadMoreDocs={() => toast.info("Document upload opens once your account is approved")}
                  onSecureAccount={() => toast.info("Two-factor settings are available under Settings")}
                  className="flex-1"
                />
                <UnlocksAfterApprovalCard className="flex-1" />
              </div>
            </div>
          ) : (
            <div className="w-full min-w-0 pb-6">
              <RecentInvoicesCard />
            </div>
          )}
        </>
      )}

      <ComplianceBreakdownModal
        open={detailsOpen}
        verificationChecks={checks}
        onClose={() => setDetailsOpen(false)}
      />

      <AddPrincipalModal
        open={addPrincipalOpen}
        existing={principals}
        onClose={() => setAddPrincipalOpen(false)}
      />
    </>
  );
}
