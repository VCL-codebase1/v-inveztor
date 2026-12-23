'use client';

import { useState } from 'react';
import { toast } from '@/lib/portal/toast';
import { DEMO_DOCUMENTS, type DemoDocument } from '@/lib/vendor-portal/section-data';
import {
  DataTable,
  FilterTabs,
  PrimaryAction,
  SectionCard,
  SectionIntro,
  StatusPill,
  formatDate,
} from './SectionUi';

type Filter = 'all' | DemoDocument['category'];

const STATUS: Record<
  DemoDocument['status'],
  { tone: 'green' | 'navy' | 'amber' | 'red'; label: string }
> = {
  verified: { tone: 'green', label: 'Verified' },
  in_review: { tone: 'navy', label: 'In review' },
  expiring: { tone: 'amber', label: 'Expiring soon' },
  rejected: { tone: 'red', label: 'Rejected' },
};

export function DocumentsView() {
  const [filter, setFilter] = useState<Filter>('all');
  const rows =
    filter === 'all' ? DEMO_DOCUMENTS : DEMO_DOCUMENTS.filter((d) => d.category === filter);
  const count = (c: DemoDocument['category']) =>
    DEMO_DOCUMENTS.filter((d) => d.category === c).length;

  return (
    <div className="flex flex-col gap-6 pb-6">
      <SectionIntro
        text="Company documents, invoice files and signed agreements in one place."
        action={
          <PrimaryAction
            onClick={() =>
              toast.info('Uploads use createDocumentUploadIntent once the API is live')
            }
          >
            + Upload document
          </PrimaryAction>
        }
      />

      <FilterTabs
        value={filter}
        onChange={setFilter}
        tabs={[
          { id: 'all', label: 'All', count: DEMO_DOCUMENTS.length },
          { id: 'KYB', label: 'Company (KYB)', count: count('KYB') },
          { id: 'Invoice', label: 'Invoices', count: count('Invoice') },
          { id: 'Agreement', label: 'Agreements', count: count('Agreement') },
          { id: 'Statement', label: 'Statements', count: count('Statement') },
        ]}
      />

      <SectionCard title="Documents">
        <DataTable
          rows={rows}
          columns={[
            {
              header: 'Name',
              cell: (d) => (
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FEE2E2] text-[10px] font-bold text-[#DC2626]">
                    PDF
                  </span>
                  <span className="font-bold">{d.name}</span>
                </div>
              ),
            },
            { header: 'Category', cell: (d) => d.category },
            {
              header: 'Size',
              cell: (d) =>
                d.sizeKb >= 1024 ? `${(d.sizeKb / 1024).toFixed(1)} MB` : `${d.sizeKb} KB`,
            },
            { header: 'Uploaded', cell: (d) => formatDate(d.uploadedAt) },
            {
              header: 'Status',
              cell: (d) => (
                <StatusPill tone={STATUS[d.status].tone}>{STATUS[d.status].label}</StatusPill>
              ),
            },
            {
              header: '',
              align: 'right',
              cell: (d) => (
                <button
                  type="button"
                  onClick={() => toast.info(`${d.name} is a demo file`)}
                  className="cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold text-[#0D2242] ring-1 ring-[#0D2242]/30 hover:bg-slate-50 dark:text-[#4DB69D]"
                >
                  {d.status === 'rejected' || d.status === 'expiring' ? 'Replace' : 'View'}
                </button>
              ),
            },
          ]}
        />
      </SectionCard>
    </div>
  );
}
