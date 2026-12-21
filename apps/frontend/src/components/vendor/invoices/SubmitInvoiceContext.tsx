"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { toast } from "@/lib/portal/toast";
import { useVendorPortal } from "@/lib/vendor-portal/store";
import { SubmitInvoiceModal } from "./SubmitInvoiceModal";

interface SubmitInvoiceContextValue {
  /** True once the vendor is verified and has added a principal + reviewed accounts. */
  canSubmit: boolean;
  /** Opens the submit flow, or explains why it is still locked. */
  openSubmitInvoice: () => void;
  open: boolean;
  closeSubmitInvoice: () => void;
}

const SubmitInvoiceContext = createContext<SubmitInvoiceContextValue>({
  canSubmit: false,
  openSubmitInvoice: () => {},
  open: false,
  closeSubmitInvoice: () => {},
});

export const useSubmitInvoice = () => useContext(SubmitInvoiceContext);

export function SubmitInvoiceProvider({ children }: { children: ReactNode }) {
  const { isVerified, onboarding } = useVendorPortal();
  const [open, setOpen] = useState(false);

  const canSubmit =
    isVerified && onboarding.action2Completed && onboarding.action3Completed;

  const openSubmitInvoice = useCallback(() => {
    if (!isVerified) {
      toast.info("Your account is under review. Invoices unlock upon compliance approval.");
      return;
    }
    if (!onboarding.action2Completed) {
      toast.info("Please add at least one principal before submitting an invoice.");
      return;
    }
    if (!onboarding.action3Completed) {
      toast.info(
        "Please mark your accounts & wallet as reviewed on the Dashboard before submitting an invoice.",
      );
      return;
    }
    setOpen(true);
  }, [isVerified, onboarding.action2Completed, onboarding.action3Completed]);

  const closeSubmitInvoice = useCallback(() => setOpen(false), []);

  const value = useMemo(
    () => ({ canSubmit, openSubmitInvoice, open, closeSubmitInvoice }),
    [canSubmit, openSubmitInvoice, open, closeSubmitInvoice],
  );

  return (
    <SubmitInvoiceContext.Provider value={value}>
      {children}
    </SubmitInvoiceContext.Provider>
  );
}

/** Renders the modal. Mount inside the portal shell so it inherits scope + theme. */
export function SubmitInvoiceHost() {
  const { open, closeSubmitInvoice } = useSubmitInvoice();
  const { principals } = useVendorPortal();
  return (
    <SubmitInvoiceModal
      open={open}
      onClose={closeSubmitInvoice}
      principals={principals}
    />
  );
}
