"use client";

import React from "react";
import { useRouter } from "next/navigation";
import type { PrincipalItem } from "@/lib/vendor-portal/types";
import { TablePagination, usePagination } from "@/components/portal/TablePagination";

export interface PrincipalsListTableProps {
  principals: PrincipalItem[];
  onAddPrincipalClick: () => void;
  onResendInvite: (item: PrincipalItem) => void;
  onUpdateRequest?: (item: PrincipalItem) => void;
}

function resolveRelationshipText(item: PrincipalItem): string {
  const isApproved = item.status === "approved";
  const isInvited = item.status === "invited";
  const isRejected = item.status === "rejected";

  if (isApproved) {
    const trades = typeof item.tradesCount === "number" ? item.tradesCount : 0;
    return `Active · ${trades} ${trades === 1 ? "trade" : "trades"}`;
  }

  if (item.relationship) {
    return item.relationship;
  }

  if (isInvited) {
    const addedDate = item.addedAt ? new Date(item.addedAt) : new Date();
    const elapsedDays = Math.floor(
      (Date.now() - addedDate.getTime()) / (1000 * 60 * 60 * 24),
    );
    const daysRemaining = Math.max(1, 14 - elapsedDays);
    return item.email
      ? `Invite sent to ${item.email} · expires in ${daysRemaining} ${daysRemaining === 1 ? "day" : "days"}`
      : "KYC submitted · compliance reviewing";
  }

  if (isRejected) {
    return item.note || "Declined by compliance review";
  }

  return item.note || "KYC submitted · compliance reviewing";
}

export function PrincipalsListTable({
  principals,
  onAddPrincipalClick,
  onResendInvite,
  onUpdateRequest,
}: PrincipalsListTableProps) {
  const router = useRouter();
  const {
    currentPage,
    setPage,
    pagedItems: pagedPrincipals,
    totalItems,
    pageSize,
  } = usePagination(principals, 10);

  return (
    <div className="w-full space-y-4 select-none font-jakarta">
      {/* Sub-header row with description + Add Principal button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-[#64748B] dark:text-slate-400">
          Add a principal to invite them for verification, then raise invoices
          against them.
        </p>

        <button
          type="button"
          onClick={onAddPrincipalClick}
          className="self-start sm:self-auto px-4 py-2.5 rounded-xl bg-portal-navy text-white text-xs font-bold shadow-btn-glow cursor-pointer transition-all active:scale-[0.98]"
        >
          + Add principal
        </button>
      </div>

      {/* Main Principals Table Card */}
      <div className="w-full rounded-2xl font-jakarta bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-xs sm:text-sm font-bold text-[#0B1526] dark:text-white">
            Your principals
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F4F6FA] dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 text-[#475569] dark:text-slate-400 font-medium text-[13px]">
                <th className="py-2.5 px-5">Principal</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4">Relationship</th>
                <th className="py-2.5 px-5 text-right" />
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {pagedPrincipals.map((item) => {
                const initials = item.name
                  .split(/\s+/)
                  .map((w) => w[0] || "")
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();

                const isApproved = item.status === "approved";
                const isInvited = item.status === "invited";
                const isActionReq = item.status === "action_required";
                const isRejected = item.status === "rejected";
                const hasRaisedInvoices = (item.invoicesCount ?? 0) > 0;
                const relationshipText = resolveRelationshipText(item);

                return (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    {/* Principal Name & Avatar */}
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-[#F5E6D3] dark:bg-amber-950/50 text-[#0B1526] dark:text-amber-300 font-bold text-xs flex items-center justify-center shrink-0">
                          {initials || "PR"}
                        </div>
                        <span className="font-bold text-[#0B1526] dark:text-white">
                          {item.name}
                        </span>
                      </div>
                    </td>

                    {/* Status Pill */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {isApproved ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#DCFCE7] dark:bg-emerald-950/50 text-[#16A34A] dark:text-emerald-400">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
                          <span>Approved</span>
                        </span>
                      ) : isInvited ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#E3EAF6] dark:bg-[#0D2242]/50 text-[#0D2242] dark:text-[#4DB69D]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#0D2242] dark:bg-[#0D2242]" />
                          <span>Invited</span>
                        </span>
                      ) : isActionReq ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                          <span>Action required</span>
                        </span>
                      ) : isRejected ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
                          <span>Rejected</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#F1D6C1] text-[#B06000]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#B06000]" />
                          <span>Under review</span>
                        </span>
                      )}
                    </td>

                    {/* Relationship Column */}
                    <td className="py-3.5 px-4 text-[#0B1526] dark:text-slate-300 max-w-xs">
                      <p className="leading-snug font-medium">
                        {relationshipText}
                      </p>
                    </td>

                    {/* Action Button */}
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      {isApproved ? (
                        hasRaisedInvoices ? (
                          <button
                            type="button"
                            onClick={() => {
                              const targetId = item.principalId || item.id;
                              router.push(
                                `/vendors/invoices?principal=${encodeURIComponent(item.name)}${targetId ? `&principalId=${encodeURIComponent(targetId)}` : ""}`,
                              );
                            }}
                            className="px-4 py-2 rounded-xl bg-portal-navy text-white text-xs font-bold shadow-btn-glow cursor-pointer transition-all active:scale-[0.98]"
                          >
                            View invoices
                          </button>
                        ) : (
                          <span className="inline-block px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-[#64748B] dark:text-slate-400 text-xs font-semibold">
                            No invoices raised yet
                          </span>
                        )
                      ) : isInvited ? (
                        (item.remindersSentCount ?? 0) >= 2 ? (
                          <span
                            className="inline-block px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-[#64748B] dark:text-slate-400 text-xs font-semibold"
                            title="Maximum reminder limit reached (2/2)"
                          >
                            Reminded (2/2)
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onResendInvite(item)}
                            className="px-4 py-2 rounded-xl bg-portal-navy hover:opacity-95 text-white text-xs font-bold shadow-btn-glow cursor-pointer transition-all active:scale-[0.98]"
                          >
                            {(item.remindersSentCount ?? 0) > 0
                              ? `Remind principal (${item.remindersSentCount}/2)`
                              : "Resend invite"}
                          </button>
                        )
                      ) : isActionReq && onUpdateRequest ? (
                        <button
                          type="button"
                          onClick={() => onUpdateRequest(item)}
                          className="px-4 py-2 rounded-xl bg-portal-navy hover:opacity-95 text-white text-xs font-bold shadow-btn-glow cursor-pointer transition-all active:scale-[0.98]"
                        >
                          Update documents
                        </button>
                      ) : (
                        <span className="inline-block px-4 py-2 rounded-xl bg-[#F1D6C1] text-[#B06000] text-xs font-bold">
                          {isRejected ? "Declined" : "Under review"}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <TablePagination
          currentPage={currentPage}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={setPage}
        />
      </div>
    </div>
  );
}
