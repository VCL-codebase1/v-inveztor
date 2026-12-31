'use client';

import { createPersistentStore } from '@/lib/portal/persistent-store';
import {
  DEFAULT_PRINCIPAL_PROFILE,
  SEED_AGREEMENTS,
  SEED_DOCUMENTS,
  SEED_HISTORY,
  SEED_LINK_REQUESTS,
  SEED_LINKED_VENDORS,
  SEED_NOTIFICATIONS,
  SEED_OBLIGATIONS,
  SEED_PENDING_INVOICES,
  SEED_SESSIONS,
  SEED_SETTINGS,
  SEED_TEAM,
  SEED_TICKETS,
} from './mock-data';
import type {
  PrincipalAccountStage,
  PrincipalPortalState,
  PrincipalSettingsState,
  PrincipalTeamMember,
} from './types';

function stateForStage(stage: PrincipalAccountStage): PrincipalPortalState {
  if (stage === 'approved_empty') {
    return {
      stage,
      profile: DEFAULT_PRINCIPAL_PROFILE,
      team: SEED_TEAM,
      pendingInvoices: [],
      history: [],
      linkRequests: [],
      linkedVendors: [],
      obligations: [],
      documents: SEED_DOCUMENTS,
      agreements: SEED_AGREEMENTS.map((a) => ({
        ...a,
        status: 'accepted',
        subtitle: 'Accepted 05 Jun 2026',
      })),
      notifications: [SEED_NOTIFICATIONS[SEED_NOTIFICATIONS.length - 1]!],
      tickets: [],
      sessions: SEED_SESSIONS,
      settings: SEED_SETTINGS,
      onTimeRate: 100,
      monthlyConfirmedLabel: '₦0 this month',
    };
  }

  return {
    stage: 'approved',
    profile: DEFAULT_PRINCIPAL_PROFILE,
    team: SEED_TEAM,
    pendingInvoices: SEED_PENDING_INVOICES,
    history: SEED_HISTORY,
    linkRequests: SEED_LINK_REQUESTS,
    linkedVendors: SEED_LINKED_VENDORS,
    obligations: SEED_OBLIGATIONS,
    documents: SEED_DOCUMENTS,
    agreements: SEED_AGREEMENTS,
    notifications: SEED_NOTIFICATIONS,
    tickets: SEED_TICKETS,
    sessions: SEED_SESSIONS,
    settings: SEED_SETTINGS,
    onTimeRate: 92,
    monthlyConfirmedLabel: '₦5.1M this month',
  };
}

const principalStore = createPersistentStore<PrincipalPortalState>(
  'v-inveztor.principal-portal.v1',
  stateForStage('approved'),
  1,
);

function todayDdMmYyyy(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function usePrincipalPortal() {
  const state = principalStore.useStore();

  const unreadCount = state.notifications.filter((n) => n.unread).length;
  const sidebarNotificationBadge = Math.min(unreadCount, 3) || 0;

  return {
    ...state,
    unreadCount,
    sidebarNotificationBadge,
    setStage: (stage: PrincipalAccountStage) => {
      principalStore.set(stateForStage(stage));
    },
    reset: () => principalStore.reset(),
    updateConfirmationEmail: (email: string) => {
      principalStore.set((prev) => ({
        ...prev,
        profile: { ...prev.profile, confirmationEmail: email.trim() },
      }));
    },
    inviteColleague: (member: Omit<PrincipalTeamMember, 'id' | 'initials' | 'tone'>) => {
      const parts = member.name.trim().split(/\s+/);
      const initials =
        parts.length >= 2
          ? `${parts[0]!.charAt(0)}${parts[1]!.charAt(0)}`.toUpperCase()
          : member.name.slice(0, 2).toUpperCase();
      principalStore.set((prev) => ({
        ...prev,
        team: [
          ...prev.team,
          {
            ...member,
            id: `tm-${Date.now()}`,
            initials,
            tone: 'blue',
          },
        ],
      }));
    },
    confirmInvoice: (invoiceId: string) => {
      principalStore.set((prev) => {
        const inv = prev.pendingInvoices.find((i) => i.id === invoiceId);
        if (!inv) return prev;
        return {
          ...prev,
          pendingInvoices: prev.pendingInvoices.filter((i) => i.id !== invoiceId),
          history: [
            {
              id: `hist-${Date.now()}`,
              invoiceNumber: inv.invoiceNumber,
              vendorName: inv.vendorName,
              vendorInitials: inv.vendorInitials,
              vendorTone: inv.vendorTone,
              amount: inv.amount,
              decidedDate: todayDdMmYyyy(),
              outcome: 'confirmed',
              detail: `Due ${inv.dueDate}`,
            },
            ...prev.history,
          ],
          obligations: [
            {
              id: `obl-${Date.now()}`,
              invoiceNumber: inv.invoiceNumber,
              vendorName: inv.vendorName,
              vendorInitials: inv.vendorInitials,
              vendorTone: inv.vendorTone,
              amount: inv.amount,
              dueDate: inv.dueDate,
              daysLabel: 'Due soon',
              status: 'due_soon',
            },
            ...prev.obligations,
          ],
        };
      });
    },
    askClarification: (invoiceId: string, note: string) => {
      principalStore.set((prev) => ({
        ...prev,
        pendingInvoices: prev.pendingInvoices.map((i) =>
          i.id === invoiceId
            ? { ...i, status: 'clarification_asked', clarificationNote: note.trim() }
            : i,
        ),
      }));
    },
    rejectInvoice: (invoiceId: string, reason: string) => {
      principalStore.set((prev) => {
        const inv = prev.pendingInvoices.find((i) => i.id === invoiceId);
        if (!inv) return prev;
        return {
          ...prev,
          pendingInvoices: prev.pendingInvoices.filter((i) => i.id !== invoiceId),
          history: [
            {
              id: `hist-${Date.now()}`,
              invoiceNumber: inv.invoiceNumber,
              vendorName: inv.vendorName,
              vendorInitials: inv.vendorInitials,
              vendorTone: inv.vendorTone,
              amount: inv.amount,
              decidedDate: todayDdMmYyyy(),
              outcome: 'rejected',
              detail: `${reason.trim()} · Not eligible for listing`,
            },
            ...prev.history,
          ],
        };
      });
    },
    acceptLinkRequest: (requestId: string) => {
      principalStore.set((prev) => {
        const req = prev.linkRequests.find((r) => r.id === requestId);
        if (!req) return prev;
        return {
          ...prev,
          linkRequests: prev.linkRequests.filter((r) => r.id !== requestId),
          linkedVendors: [
            {
              id: `ven-${Date.now()}`,
              vendorName: req.vendorName,
              vendorInitials: req.vendorInitials,
              vendorTone: req.vendorTone,
              rcNumber: req.rcNumber,
              tradesCount: req.tradesCount,
              paymentTermsDays: req.paymentTermsDays,
              linkedSince: todayDdMmYyyy(),
              totalConfirmedAmount: 0,
            },
            ...prev.linkedVendors,
          ],
        };
      });
    },
    declineLinkRequest: (requestId: string) => {
      principalStore.set((prev) => ({
        ...prev,
        linkRequests: prev.linkRequests.filter((r) => r.id !== requestId),
      }));
    },
    markObligationPaid: (obligationId: string) => {
      principalStore.set((prev) => ({
        ...prev,
        obligations: prev.obligations.map((o) =>
          o.id === obligationId ? { ...o, status: 'paid', daysLabel: 'Paid' } : o,
        ),
      }));
    },
    uploadDocument: (title: string, fileName: string) => {
      principalStore.set((prev) => ({
        ...prev,
        documents: [
          {
            id: `doc-${Date.now()}`,
            title: title.trim(),
            subtitle: `Supporting · Uploaded ${todayDdMmYyyy()}`,
            status: 'available',
            fileName: fileName || 'supporting-document.pdf',
          },
          ...prev.documents,
        ],
      }));
    },
    acceptAgreement: (agreementId: string) => {
      principalStore.set((prev) => ({
        ...prev,
        agreements: prev.agreements.map((a) =>
          a.id === agreementId
            ? { ...a, status: 'accepted', subtitle: `Accepted ${todayDdMmYyyy()}` }
            : a,
        ),
      }));
    },
    markNotificationRead: (id: string) => {
      principalStore.set((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === id ? { ...n, unread: false } : n)),
      }));
    },
    markAllNotificationsRead: () => {
      principalStore.set((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => ({ ...n, unread: false })),
      }));
    },
    openSupportTicket: (subject: string) => {
      principalStore.set((prev) => ({
        ...prev,
        tickets: [
          {
            id: `tkt-${Date.now()}`,
            ticketNumber: `TKT-${3012 + prev.tickets.length}`,
            subject: subject.trim(),
            status: 'open',
          },
          ...prev.tickets,
        ],
      }));
    },
    toggleSetting: (key: keyof PrincipalSettingsState) => {
      principalStore.set((prev) => ({
        ...prev,
        settings: { ...prev.settings, [key]: !prev.settings[key] },
      }));
    },
    signOutSession: (sessionId: string) => {
      principalStore.set((prev) => ({
        ...prev,
        sessions: prev.sessions.filter((s) => s.id !== sessionId),
      }));
    },
    signOutOtherSessions: () => {
      principalStore.set((prev) => ({
        ...prev,
        sessions: prev.sessions.filter((s) => s.isCurrent),
      }));
    },
  };
}
