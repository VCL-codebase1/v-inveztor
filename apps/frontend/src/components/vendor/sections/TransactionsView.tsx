'use client';

import { useMemo, useState } from 'react';
import { TablePagination, usePagination } from '@/components/portal/TablePagination';
import { toast } from '@/lib/portal/toast';
import { DEMO_TRANSACTIONS, type DemoTransaction } from '@/lib/vendor-portal/section-data';
import { cn } from '@/lib/cn';
import {
  DataTable,
  FilterTabs,
  SectionCard,
  StatGrid,
  StatusPill,
  formatDateTime,
  formatNgn,
} from './SectionUi';

type Filter = 'all' | 'credit' | 'debit' | 'pending' | 'failed';

const TYPE_LABEL: Record<DemoTransaction['type'], string> = {
  disbursement: 'Disbursement',
  repayment: 'Repayment',
  fee: 'Platform fee',
  withdrawal: 'Withdrawal',
  late_fee: 'Late fee',
  refund: 'Refund',
};

export function TransactionsView({ limit }: { limit?: number }) {
  const [txns, setTxns] = useState(() =>
    [...DEMO_TRANSACTIONS].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt)),
  );
  const [filter, setFilter] = useState<Filter>('all');

  const rows = useMemo(
    () =>
      txns.filter((t) =>
        filter === 'all'
          ? true
          : filter === 'credit' || filter === 'debit'
            ? t.direction === filter
            : t.status === filter,
      ),
    [txns, filter],
  );
  const { currentPage, setPage, pagedItems, totalItems, pageSize } = usePagination(
    rows,
    limit ?? 8,
  );

  const inflow = txns
    .filter((t) => t.direction === 'credit' && t.status === 'completed')
    .reduce((s, t) => s + t.amount, 0);
  const outflow = txns
    .filter((t) => t.direction === 'debit' && t.status === 'completed')
    .reduce((s, t) => s + t.amount, 0);

  const retry = (txn: DemoTransaction) => {
    setTxns((prev) => prev.map((t) => (t.id === txn.id ? { ...t, status: 'pending' } : t)));
    toast.success(`${txn.reference} resubmitted`);
  };

  return (
    <div className="flex flex-col gap-6 pb-6">
      {!limit ? (
        <StatGrid
          stats={[
            { label: 'Money in', value: formatNgn(inflow), hint: 'Completed credits' },
            { label: 'Money out', value: formatNgn(outflow), hint: 'Completed debits' },
            { label: 'Pending', value: String(txns.filter((t) => t.status === 'pending').length) },
            {
              label: 'Failed',
              value: String(txns.filter((t) => t.status === 'failed').length),
              hint: 'Can be retried',
            },
          ]}
        />
      ) : null}

      {!limit ? (
        <FilterTabs
          value={filter}
          onChange={(f) => {
            setFilter(f);
            setPage(1);
          }}
          tabs={[
            { id: 'all', label: 'All', count: txns.length },
            { id: 'credit', label: 'Money in' },
            { id: 'debit', label: 'Money out' },
            { id: 'pending', label: 'Pending' },
            { id: 'failed', label: 'Failed' },
          ]}
        />
      ) : null}

      <SectionCard title={limit ? 'Recent transactions' : 'All transactions'}>
        <DataTable
          rows={limit ? rows.slice(0, limit) : pagedItems}
          columns={[
            {
              header: 'Description',
              cell: (t) => (
                <div>
                  <p className="font-bold">{t.description}</p>
                  <p className="mt-0.5 text-[11px] text-[#64748B] dark:text-slate-400">
                    {t.reference} · {t.accountName}
                  </p>
                </div>
              ),
            },
            { header: 'Type', cell: (t) => TYPE_LABEL[t.type] },
            { header: 'Date', cell: (t) => formatDateTime(t.occurredAt) },
            {
              header: 'Status',
              cell: (t) => (
                <StatusPill
                  tone={
                    t.status === 'completed' ? 'green' : t.status === 'pending' ? 'amber' : 'red'
                  }
                >
                  {t.status === 'completed'
                    ? 'Completed'
                    : t.status === 'pending'
                      ? 'Pending'
                      : 'Failed'}
                </StatusPill>
              ),
            },
            {
              header: 'Amount',
              align: 'right',
              cell: (t) => (
                <span
                  className={cn(
                    'font-semibold',
                    t.direction === 'credit' ? 'text-[#16A34A]' : 'text-[#0B1526] dark:text-white',
                  )}
                >
                  {t.direction === 'credit' ? '+' : '−'}
                  {formatNgn(t.amount)}
                </span>
              ),
            },
            {
              header: '',
              align: 'right',
              cell: (t) =>
                t.status === 'failed' ? (
                  <button
                    type="button"
                    onClick={() => retry(t)}
                    className="cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold text-[#0D2242] ring-1 ring-[#0D2242]/30 hover:bg-slate-50 dark:text-[#4DB69D]"
                  >
                    Retry
                  </button>
                ) : null,
            },
          ]}
        />
        {!limit ? (
          <div className="px-5 pb-4">
            <TablePagination
              currentPage={currentPage}
              totalItems={totalItems}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </div>
        ) : null}
      </SectionCard>
    </div>
  );
}
