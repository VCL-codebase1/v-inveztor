"use client";

import { Modal } from "@/components/portal/ui/Modal";
import type {
  VerificationCheckStatus,
  VerificationChecksState,
} from "@/lib/vendor-portal/types";

const CHECK_LABELS: Array<{ key: keyof VerificationChecksState; label: string }> = [
  { key: "businessInformation", label: "Business Information" },
  { key: "registrationDocuments", label: "Registration Documents" },
  { key: "taxAndVat", label: "Tax and VAT" },
  { key: "businessLocation", label: "Business Location" },
  { key: "directorsShareholders", label: "Directors & Shareholders" },
  { key: "contactPersons", label: "Contact Persons" },
  { key: "bankAccount", label: "Bank Account" },
  { key: "guarantors", label: "Guarantors" },
  { key: "transactionPin", label: "Transaction PIN" },
];

const PILLS: Record<VerificationCheckStatus, { label: string; cls: string; dot: string; pulse?: boolean }> = {
  verified: {
    label: "Verified",
    cls: "bg-[#DCFCE7] dark:bg-emerald-950/50 text-[#16A34A] dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/30",
    dot: "bg-[#16A34A]",
  },
  action_required: {
    label: "Action required",
    cls: "bg-[#FEF3C7] dark:bg-amber-950/50 text-[#D97706] dark:text-amber-400 border-amber-100 dark:border-amber-900/30",
    dot: "bg-[#D97706]",
    pulse: true,
  },
  rejected: {
    label: "Rejected",
    cls: "bg-[#FEE2E2] dark:bg-red-950/50 text-[#DC2626] dark:text-red-400 border-red-100 dark:border-red-900/30",
    dot: "bg-[#DC2626]",
  },
  in_review: {
    label: "In review",
    cls: "bg-[#EEF2F9] dark:bg-[#0D2242]/50 text-[#0D2242] dark:text-[#4DB69D] border-[#D5DEEC] dark:border-[#1B3A63]/30",
    dot: "bg-[#0D2242]",
  },
};

export interface ComplianceBreakdownModalProps {
  open: boolean;
  verificationChecks: VerificationChecksState;
  onClose: () => void;
}

export function ComplianceBreakdownModal({
  open,
  verificationChecks,
  onClose,
}: ComplianceBreakdownModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      width={680}
      title={
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#0D2242]" />
          Compliance Verification Breakdown
        </span>
      }
    >
      <div className="space-y-4 py-1 text-xs">
        <p className="text-slate-500 dark:text-slate-400">
          Each of the 9 compliance checks below is independently verified by our
          compliance team:
        </p>

        <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200/80 dark:divide-slate-800 dark:border-slate-800">
          {CHECK_LABELS.map((item) => {
            const pill = PILLS[verificationChecks[item.key] || "in_review"];
            return (
              <div
                key={item.key}
                className="flex items-center justify-between gap-3 bg-white p-3 hover:bg-slate-50/60 dark:bg-slate-900 dark:hover:bg-slate-800/40"
              >
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  {item.label}
                </p>
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${pill.cls}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${pill.dot} ${pill.pulse ? "animate-pulse" : ""}`} />
                  {pill.label}
                </span>
              </div>
            );
          })}
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 cursor-pointer rounded-xl bg-[#0D2242] px-5 py-2 text-xs font-semibold text-white hover:bg-[#16305C] sm:min-h-0"
          >
            Done
          </button>
        </div>
      </div>
    </Modal>
  );
}
