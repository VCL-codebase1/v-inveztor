'use client';

import { useMemo, useState } from 'react';
import { toast } from '@/lib/portal/toast';
import { DEMO_BIDS, type DemoBid } from '@/lib/vendor-portal/section-data';
import {
  DataTable,
  FilterTabs,
  SectionCard,
  SectionIntro,
  StatGrid,
  StatusPill,
  formatDateTime,
  formatNgn,
} from './SectionUi';

const STATUS: Record<
  DemoBid['status'],
  { tone: 'green' | 'navy' | 'amber' | 'red' | 'slate'; label: string }
> = {
  leading: { tone: 'green', label: 'Leading' },
  active: { tone: 'navy', label: 'Active' },
  outbid: { tone: 'amber', label: 'Outbid' },
  accepted: { tone: 'slate', label: 'Accepted' },
  withdrawn: { tone: 'red', label: 'Withdrawn' },
};

type Filter = 'all' | 'open' | 'accepted';

export function BiddingView() {
  const [bids, setBids] = useState(DEMO_BIDS);
  const [filter, setFilter] = useState<Filter>('open');

  const open = bids.filter(
    (b) => b.status === 'leading' || b.status === 'active' || b.status === 'outbid',
  );
  const rows = useMemo(
    () =>
      filter === 'all'
        ? bids
        : filter === 'open'
          ? open
          : bids.filter((b) => b.status === 'accepted'),
    [bids, filter, open],
  );
  const auctions = new Set(open.map((b) => b.invoiceNumber)).size;
  const best = Math.min(...open.map((b) => b.discountRatePercent));

  const accept = (bid: DemoBid) => {
    setBids((prev) =>
      prev.map((b) =>
        b.id === bid.id
          ? { ...b, status: 'accepted' }
          : b.invoiceNumber === bid.invoiceNumber && b.status !== 'accepted'
            ? { ...b, status: 'withdrawn' }
            : b,
      ),
    );
    toast.success(`Bid from ${bid.financierLabel} accepted for ${bid.invoiceNumber}`);
  };

  return (
    <div className="flex flex-col gap-6 pb-6">
      <StatGrid
        stats={[
          {
            label: 'Live auctions',
            value: String(auctions),
            hint: 'Invoices currently open to financiers',
          },
          { label: 'Open bids', value: String(open.length) },
          {
            label: 'Best discount rate',
            value: Number.isFinite(best) ? `${best}%` : '—',
            hint: 'Lowest across live auctions',
          },
          {
            label: 'Accepted this year',
            value: String(bids.filter((b) => b.status === 'accepted').length),
          },
        ]}
      />

      <SectionIntro text="Compare financier offers on your live invoices and accept the one that works best." />

      <FilterTabs
        value={filter}
        onChange={setFilter}
        tabs={[
          { id: 'open', label: 'Open', count: open.length },
          { id: 'accepted', label: 'Accepted' },
          { id: 'all', label: 'All', count: bids.length },
        ]}
      />

      <SectionCard title="Bids on your invoices">
        <DataTable
          rows={rows}
          columns={[
            {
              header: 'Invoice',
              cell: (b) => <span className="font-bold">{b.invoiceNumber}</span>,
            },
            { header: 'Principal', cell: (b) => b.principalName },
            { header: 'Financier', cell: (b) => b.financierLabel },
            { header: 'Discount', cell: (b) => `${b.discountRatePercent}%`, align: 'right' },
            { header: 'Advance', cell: (b) => `${b.advanceRatePercent}%`, align: 'right' },
            {
              header: 'Net payout',
              cell: (b) => <span className="font-semibold">{formatNgn(b.netPayout)}</span>,
              align: 'right',
            },
            { header: 'Received', cell: (b) => formatDateTime(b.submittedAt) },
            {
              header: 'Status',
              cell: (b) => (
                <StatusPill tone={STATUS[b.status].tone}>{STATUS[b.status].label}</StatusPill>
              ),
            },
            {
              header: '',
              align: 'right',
              cell: (b) =>
                b.status === 'leading' || b.status === 'active' ? (
                  <button
                    type="button"
                    onClick={() => accept(b)}
                    className="shadow-btn-glow cursor-pointer rounded-xl bg-portal-navy px-4 py-2 text-xs font-bold text-white active:scale-[0.98]"
                  >
                    Accept
                  </button>
                ) : null,
            },
          ]}
        />
      </SectionCard>
    </div>
  );
}
