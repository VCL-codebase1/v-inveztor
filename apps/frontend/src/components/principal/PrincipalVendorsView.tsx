'use client';

import { useState } from 'react';
import { PORTAL_CARD, PORTAL_CARD_TITLE } from '@/components/portal/ui/card';
import { toast } from '@/lib/portal/toast';
import { usePrincipalPortal } from '@/lib/principal-portal/store';
import { cn } from '@/lib/cn';
import {
  FilterPillBar,
  formatNaira,
  PrincipalHeroBanner,
  StatusPill,
  VendorAvatar,
} from './PrincipalUi';

type VendorsTab = 'requests' | 'linked';

export function PrincipalVendorsView() {
  const { linkRequests, linkedVendors, acceptLinkRequest, declineLinkRequest } =
    usePrincipalPortal();
  const [tab, setTab] = useState<VendorsTab>('requests');

  return (
    <div className="animate-smart-ease-out space-y-5">
      <PrincipalHeroBanner
        title="Vendors"
        subtitle="Suppliers who raise invoices against your company."
        pills={[`${linkedVendors.length} linked`, `${linkRequests.length} link request`]}
        icon={
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="4" y="2" width="16" height="20" rx="2" />
            <path d="M9 22v-4h6v4" />
            <path d="M8 6h.01" />
            <path d="M16 6h.01" />
            <path d="M12 6h.01" />
            <path d="M12 10h.01" />
            <path d="M12 14h.01" />
            <path d="M16 10h.01" />
            <path d="M16 14h.01" />
            <path d="M8 10h.01" />
            <path d="M8 14h.01" />
          </svg>
        }
      />

      <FilterPillBar
        value={tab}
        onChange={setTab}
        items={[
          { id: 'requests', label: `Link requests ${linkRequests.length}` },
          { id: 'linked', label: `Linked vendors ${linkedVendors.length}` },
        ]}
      />

      {tab === 'requests' ? (
        <section className={cn(PORTAL_CARD, 'overflow-hidden')}>
          <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
            <h3 className={PORTAL_CARD_TITLE}>Link requests</h3>
          </div>

          {linkRequests.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-[#64748B]">
              No pending vendor link requests.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {linkRequests.map((req) => (
                <div
                  key={req.id}
                  className="flex flex-col justify-between gap-4 px-5 py-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-3">
                    <VendorAvatar initials={req.vendorInitials} tone={req.vendorTone} />
                    <div>
                      <p className="text-[13.5px] font-bold text-[#0B1526] dark:text-white">
                        {req.vendorName}
                      </p>
                      <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                        {req.rcNumber} · {req.tradesCount} trades with you · {req.paymentTermsDays}{' '}
                        days terms · requested {req.requestedDate}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <button
                      type="button"
                      onClick={() => {
                        declineLinkRequest(req.id);
                        toast.info(`Declined link request from ${req.vendorName}`);
                      }}
                      className="cursor-pointer rounded-xl border border-[#E2E8F0] bg-white px-4 py-1.5 text-xs font-semibold text-[#0B1526] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      Decline
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        acceptLinkRequest(req.id);
                        toast.success(`${req.vendorName} linked to your principal account`);
                      }}
                      className="cursor-pointer rounded-xl bg-portal-navy px-4 py-1.5 text-xs font-bold text-white hover:bg-[#16305c]"
                    >
                      Accept
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="border-t border-slate-100 px-5 py-3.5 dark:border-slate-800">
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              Accepting lets this vendor raise invoices against your company. You still confirm
              every invoice yourself.
            </p>
          </div>
        </section>
      ) : (
        <section className={cn(PORTAL_CARD, 'overflow-hidden')}>
          <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
            <h3 className={PORTAL_CARD_TITLE}>Linked vendors</h3>
          </div>

          {linkedVendors.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-[#64748B]">
              No linked vendors yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {linkedVendors.map((ven) => (
                <div
                  key={ven.id}
                  className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-3">
                    <VendorAvatar initials={ven.vendorInitials} tone={ven.vendorTone} />
                    <div>
                      <p className="text-[13.5px] font-bold text-[#0B1526] dark:text-white">
                        {ven.vendorName}
                      </p>
                      <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                        {ven.rcNumber} · {ven.tradesCount} trades · {ven.paymentTermsDays} days
                        terms · linked {ven.linkedSince}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 self-end sm:self-auto">
                    <span className="font-mono text-xs font-semibold text-[#0B1526] dark:text-white">
                      {formatNaira(ven.totalConfirmedAmount)} confirmed
                    </span>
                    <StatusPill label="Linked" tone="green" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
