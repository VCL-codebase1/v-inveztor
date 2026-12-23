"use client";

import { useSyncExternalStore } from "react";
import { createPersistentStore } from "@/lib/portal/persistent-store";
import { ONBOARDING_STORAGE_KEY } from "@/lib/idf-vendor-onboarding";
import {
  CHECKS_IN_REVIEW,
  CHECKS_VERIFIED,
  DEFAULT_VENDOR_NAME,
  PRINCIPAL_DIRECTORY,
  PRINCIPALS_IN_PROGRESS,
  SEED_INVOICES,
  SEED_PORTFOLIO,
  SEED_PORTFOLIO_OVERDUE,
} from "./mock-data";
import type {
  ActionId,
  InvoiceItem,
  OnboardingState,
  PreviewStage,
  PrincipalItem,
  VendorPortalState,
} from "./types";

const ONBOARDING_REVIEW: OnboardingState = {
  isVerified: false,
  completedActions: [],
  action1Completed: false,
  action2Completed: false,
  action3Completed: false,
  action4Completed: false,
};

const ONBOARDING_VERIFIED: OnboardingState = {
  isVerified: true,
  completedActions: ["action_1"],
  action1Completed: true,
  action2Completed: false,
  action3Completed: false,
  action4Completed: false,
};

const ONBOARDING_ACTIVE: OnboardingState = {
  isVerified: true,
  completedActions: ["action_1", "action_2", "action_3", "action_4"],
  action1Completed: true,
  action2Completed: true,
  action3Completed: true,
  action4Completed: true,
};

const INITIAL: VendorPortalState = {
  stage: "under_review",
  checks: CHECKS_IN_REVIEW,
  onboarding: ONBOARDING_REVIEW,
  invoices: [],
  principals: [],
  unreadNotifications: 3,
};

function stateForStage(stage: PreviewStage): VendorPortalState {
  switch (stage) {
    case "under_review":
      return { ...INITIAL };
    case "verified":
      return {
        ...INITIAL,
        stage,
        checks: CHECKS_VERIFIED,
        onboarding: ONBOARDING_VERIFIED,
      };
    case "active":
    case "active_overdue":
      return {
        ...INITIAL,
        stage,
        checks: CHECKS_VERIFIED,
        onboarding: ONBOARDING_ACTIVE,
        invoices: SEED_INVOICES,
        principals: [...PRINCIPAL_DIRECTORY, ...PRINCIPALS_IN_PROGRESS],
        portfolio: stage === "active" ? SEED_PORTFOLIO : SEED_PORTFOLIO_OVERDUE,
      };
  }
}

/** Demo default: the populated Active account so every screen has data. */
const DEMO_DEFAULT = stateForStage("active");

const store = createPersistentStore<VendorPortalState>(
  "vi-vendor-portal",
  DEMO_DEFAULT,
  4,
);

export const useVendorPortalState = store.useStore;

/* ------------------------------ actions ------------------------------ */

export const vendorPortalActions = {
  setStage(stage: PreviewStage) {
    store.set(stateForStage(stage));
  },

  reset() {
    store.reset();
  },

  completeAction(action: ActionId) {
    store.set((prev) => {
      const completedActions = Array.from(
        new Set([...prev.onboarding.completedActions, action]),
      );
      return {
        ...prev,
        onboarding: {
          ...prev.onboarding,
          completedActions,
          action1Completed: completedActions.includes("action_1"),
          action2Completed: completedActions.includes("action_2"),
          action3Completed: completedActions.includes("action_3"),
          action4Completed: completedActions.includes("action_4"),
        },
      };
    });
  },

  addPrincipal(principal: Omit<PrincipalItem, "id" | "addedAt"> & { id?: string }) {
    store.set((prev) => {
      if (prev.principals.some((p) => p.name === principal.name)) return prev;
      const item: PrincipalItem = {
        ...principal,
        id: principal.id ?? `prn-${prev.principals.length + 1}-${principal.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        addedAt: "2026-12-21",
      };
      const completedActions = Array.from(
        new Set([...prev.onboarding.completedActions, "action_2"]),
      );
      return {
        ...prev,
        principals: [...prev.principals, item],
        onboarding: {
          ...prev.onboarding,
          completedActions,
          action2Completed: true,
        },
      };
    });
  },

  addInvoice(invoice: InvoiceItem) {
    store.set((prev) => {
      const completedActions = Array.from(
        new Set([...prev.onboarding.completedActions, "action_4"]),
      );
      return {
        ...prev,
        invoices: [invoice, ...prev.invoices],
        onboarding: {
          ...prev.onboarding,
          completedActions,
          action4Completed: true,
        },
      };
    });
  },

  resendPrincipalInvite(principalId: string) {
    store.set((prev) => ({
      ...prev,
      principals: prev.principals.map((p) =>
        p.id === principalId
          ? {
              ...p,
              inviteSentAt: new Date().toISOString(),
              remindersSentCount: (p.remindersSentCount ?? 0) + 1,
            }
          : p,
      ),
    }));
  },

  remindPrincipal(invoiceId: string) {
    store.set((prev) => ({
      ...prev,
      invoices: prev.invoices.map((i) =>
        i.id === invoiceId
          ? {
              ...i,
              remindersSentCount: (i.remindersSentCount ?? 0) + 1,
              lastRemindedAt: new Date().toISOString(),
            }
          : i,
      ),
    }));
  },

  withdrawInvoice(invoiceId: string) {
    store.set((prev) => ({
      ...prev,
      invoices: prev.invoices.map((i) =>
        i.id === invoiceId ? { ...i, status: "withdrawn" } : i,
      ),
    }));
  },

  markNotificationsRead() {
    store.set((prev) => ({ ...prev, unreadNotifications: 0 }));
  },
};

/* ------------------------------ derived ------------------------------ */

export function useVendorPortal() {
  const state = useVendorPortalState();
  const { onboarding } = state;
  const isVerified = state.stage !== "under_review" || onboarding.isVerified;
  const doneCount = [
    isVerified,
    onboarding.action2Completed,
    onboarding.action3Completed,
    onboarding.action4Completed,
  ].filter(Boolean).length;

  return {
    ...state,
    isVerified,
    doneCount,
    hasSubmittedInvoice: state.invoices.length > 0 || onboarding.action4Completed,
    ...vendorPortalActions,
  };
}

/* ------------------------- identity (from onboarding) ------------------------- */

function readCompanyName(): string {
  try {
    const raw = window.localStorage.getItem(ONBOARDING_STORAGE_KEY);
    if (!raw) return DEFAULT_VENDOR_NAME;
    const parsed = JSON.parse(raw) as { companyName?: string };
    return parsed.companyName?.trim() || DEFAULT_VENDOR_NAME;
  } catch {
    return DEFAULT_VENDOR_NAME;
  }
}

function subscribeStorage(cb: () => void) {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "V";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

/** Vendor display name, taken from the onboarding draft the user just submitted. */
export function useVendorIdentity() {
  const vendorName = useSyncExternalStore(
    subscribeStorage,
    readCompanyName,
    () => DEFAULT_VENDOR_NAME,
  );
  return { vendorName, vendorInitials: initialsOf(vendorName) };
}
