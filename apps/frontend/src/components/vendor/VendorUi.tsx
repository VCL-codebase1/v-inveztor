'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Modal } from '@/components/portal/ui/Modal';
import { cn } from '@/lib/cn';
import { ComplianceBreakdownModal } from '@/components/vendor/dashboard/VendorDashboardModals';
import { LOCKED_FEATURES, type LockedFeatureKey } from '@/lib/vendor-portal/nav';
import { useVendorPortal } from '@/lib/vendor-portal/store';

const LOCKED_BTN =
  'h-[49px] cursor-pointer rounded-[14px] text-[15.5px] font-semibold shadow-[0_0_22px_rgba(120,190,255,0.4)] transition-all active:scale-[0.98]';

interface VendorUiContextValue {
  /** Opens the "Available after verification" dialog for a locked feature. */
  openLocked: (feature: LockedFeatureKey) => void;
  /** Opens the compliance verification status breakdown. */
  openVerificationStatus: () => void;
  /** @internal state read by <VendorUiDialogs />. */
  locked: LockedFeatureKey | null;
  statusOpen: boolean;
  closeLocked: () => void;
  closeStatus: () => void;
}

const VendorUiContext = createContext<VendorUiContextValue>({
  openLocked: () => {},
  openVerificationStatus: () => {},
  locked: null,
  statusOpen: false,
  closeLocked: () => {},
  closeStatus: () => {},
});

export const useVendorUi = () => useContext(VendorUiContext);

/** Page-level dialogs shared by the sidebar, header and dashboard cards. */
export function VendorUiProvider({ children }: { children: ReactNode }) {
  const [locked, setLocked] = useState<LockedFeatureKey | null>(null);
  const [statusOpen, setStatusOpen] = useState(false);

  const openLocked = useCallback((feature: LockedFeatureKey) => setLocked(feature), []);
  const openVerificationStatus = useCallback(() => setStatusOpen(true), []);

  const closeLocked = useCallback(() => setLocked(null), []);
  const closeStatus = useCallback(() => setStatusOpen(false), []);

  const value = useMemo(
    () => ({ openLocked, openVerificationStatus, locked, statusOpen, closeLocked, closeStatus }),
    [openLocked, openVerificationStatus, locked, statusOpen, closeLocked, closeStatus],
  );

  return <VendorUiContext.Provider value={value}>{children}</VendorUiContext.Provider>;
}

/**
 * Renders the shared dialogs. Must be mounted inside the portal shell so the
 * dialogs pick up the portal-scoped design tokens.
 */
export function VendorUiDialogs() {
  const { checks } = useVendorPortal();
  const { locked, statusOpen, openVerificationStatus, closeLocked, closeStatus } = useVendorUi();

  return (
    <>
      <Modal
        open={locked !== null}
        onClose={closeLocked}
        hideClose
        width={656}
        variant="dialog"
        bodyClassName="sm:pb-[39px]"
        title={<span className="text-[27.9px]">Available after verification</span>}
      >
        <div className="mt-[7px] flex min-h-[63px] items-center">
          <p className="font-jakarta text-[16.17px] leading-[21px] text-[#727272] dark:text-slate-400">
            {locked ? LOCKED_FEATURES[locked] : ''} This unlocks once compliance approves your
            documents. Your application is under review now.
          </p>
        </div>
        <div className="mt-[15px] flex justify-center gap-[23px] sm:justify-end sm:pr-[7px]">
          <button
            type="button"
            onClick={closeLocked}
            className={cn(
              LOCKED_BTN,
              'w-[188px] border border-[#0E213F] bg-white text-[#0E213F] hover:bg-[#F4F8FD] dark:bg-slate-800 dark:text-white',
            )}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              closeLocked();
              openVerificationStatus();
            }}
            className={cn(LOCKED_BTN, 'w-[209px] bg-[#0E213F] text-white hover:bg-[#16305C]')}
          >
            View verification status
          </button>
        </div>
      </Modal>

      <ComplianceBreakdownModal
        open={statusOpen}
        verificationChecks={checks}
        onClose={closeStatus}
      />
    </>
  );
}
