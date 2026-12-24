'use client';

import { PORTAL_CARD } from '@/components/portal/ui/card';
import { toast } from '@/lib/portal/toast';
import { DEMO_FAQS, DEMO_TICKETS, type DemoTicket } from '@/lib/vendor-portal/section-data';
import { cn } from '@/lib/cn';
import {
  DataTable,
  PrimaryAction,
  SectionCard,
  SectionIntro,
  StatusPill,
  formatDateTime,
} from './SectionUi';

const STATUS: Record<DemoTicket['status'], { tone: 'navy' | 'amber' | 'green'; label: string }> = {
  open: { tone: 'navy', label: 'Open' },
  awaiting_you: { tone: 'amber', label: 'Awaiting your reply' },
  resolved: { tone: 'green', label: 'Resolved' },
};

export function SupportView() {
  return (
    <div className="flex flex-col gap-6 pb-6">
      <SectionIntro
        text="Reach the V-Inveztor team or find quick answers."
        action={
          <PrimaryAction onClick={() => toast.info('Ticket creation is not wired in the demo')}>
            + New request
          </PrimaryAction>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        {[
          {
            title: 'Email',
            value: 'support@v-inveztor.com',
            hint: 'Replies within 4 working hours',
          },
          { title: 'Phone', value: '+234 700 000 0000', hint: 'Mon-Fri, 8am-6pm WAT' },
          { title: 'ZurixAI', value: 'Ask the assistant', hint: 'Bottom-right of every page' },
        ].map((c) => (
          <div key={c.title} className={cn(PORTAL_CARD, 'p-5')}>
            <p className="text-[11px] font-semibold tracking-wide text-[#64748B] uppercase">
              {c.title}
            </p>
            <p className="mt-2 text-sm font-bold text-[#0B1526] dark:text-white">{c.value}</p>
            <p className="mt-1 text-[11px] text-[#64748B] dark:text-slate-400">{c.hint}</p>
          </div>
        ))}
      </div>

      <SectionCard title="Your requests">
        <DataTable
          rows={DEMO_TICKETS}
          columns={[
            { header: 'Reference', cell: (t) => <span className="font-bold">{t.id}</span> },
            { header: 'Subject', cell: (t) => t.subject },
            { header: 'Last update', cell: (t) => formatDateTime(t.updatedAt) },
            {
              header: 'Status',
              cell: (t) => (
                <StatusPill tone={STATUS[t.status].tone}>{STATUS[t.status].label}</StatusPill>
              ),
            },
          ]}
        />
      </SectionCard>

      <SectionCard title="Frequently asked questions">
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {DEMO_FAQS.map((f) => (
            <details key={f.q} className="group px-5 py-3.5">
              <summary className="cursor-pointer list-none text-xs font-bold text-[#0B1526] dark:text-white">
                <span className="mr-2 inline-block transition-transform group-open:rotate-90">
                  ›
                </span>
                {f.q}
              </summary>
              <p className="mt-2 pl-4 text-xs text-[#64748B] dark:text-slate-400">{f.a}</p>
            </details>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
