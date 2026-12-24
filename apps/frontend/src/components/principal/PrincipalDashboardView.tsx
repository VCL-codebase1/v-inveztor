'use client';

import { useState } from 'react';
import Link from 'next/link';
import { PORTAL_CARD, PORTAL_CARD_TITLE } from '@/components/portal/ui/card';
import { INVOICE_VALUE_TREND } from '@/lib/principal-portal/mock-data';
import { usePrincipalPortal } from '@/lib/principal-portal/store';
import type { PrincipalPendingInvoice } from '@/lib/principal-portal/types';
import { cn } from '@/lib/cn';
import { formatNaira, InvoiceReviewModal, StatusPill, VendorAvatar } from './PrincipalUi';

const DONUT_RADIUS = 38;
const DONUT_STROKE = 11;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

export function PrincipalDashboardView() {
  const {
    pendingInvoices,
    history,
    obligations,
    linkRequests,
    agreements,
    onTimeRate,
    monthlyConfirmedLabel,
  } = usePrincipalPortal();
  const [reviewing, setReviewing] = useState<PrincipalPendingInvoice | null>(null);

  const dueSoonObligations = obligations.filter((o) => o.status === 'due_soon');
  const overdueObligations = obligations.filter((o) => o.status === 'overdue');
  const paidObligations = obligations.filter((o) => o.status === 'paid');
  const rejectedCount = history.filter((h) => h.outcome === 'rejected').length;

  const dueSoonTotal = dueSoonObligations.reduce((s, o) => s + o.amount, 0);
  const overdueTotal = overdueObligations.reduce((s, o) => s + o.amount, 0);
  const firstOverdue = overdueObligations[0];
  const dueOrPaidCount = dueSoonObligations.length + paidObligations.length;

  const totalInvoicesCount =
    pendingInvoices.length + dueOrPaidCount + overdueObligations.length + rejectedCount;

  const slices = [
    { label: 'To confirm', count: pendingInvoices.length, color: '#C67C0F' },
    { label: 'Due or paid', count: dueOrPaidCount, color: '#1FA463' },
    { label: 'Overdue', count: overdueObligations.length, color: '#DC344E' },
    { label: 'Rejected', count: rejectedCount, color: '#94A3B8' },
  ];

  let cumulative = 0;
  const arcs = slices.map((s) => {
    const ratio = totalInvoicesCount > 0 ? s.count / totalInvoicesCount : 0;
    const arc = {
      ...s,
      dash: `${ratio * DONUT_CIRCUMFERENCE} ${DONUT_CIRCUMFERENCE}`,
      offset: -cumulative * DONUT_CIRCUMFERENCE,
    };
    cumulative += ratio;
    return arc;
  });

  const coords = INVOICE_VALUE_TREND.map((pt, i) => ({
    x: (i / (INVOICE_VALUE_TREND.length - 1)) * 100,
    y: (1 - pt.ratio) * 100,
  }));
  const linePoints = coords.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPoints = `0,100 ${linePoints} 100,100`;
  const lastCoord = coords[coords.length - 1]!;

  const pendingAgreement = agreements.find((a) => a.status === 'action_required');
  const requiredActions: {
    id: string;
    dotClass: string;
    bgClass: string;
    title: string;
    subtitle: string;
    href: string;
  }[] = [];

  if (linkRequests[0]) {
    requiredActions.push({
      id: 'act-link',
      dotClass: 'bg-[#D97706]',
      bgClass: 'bg-[#FEF3C7]',
      title: `${linkRequests[0].vendorName} wants to link to you`,
      subtitle: 'Accept or decline',
      href: '/principals/vendors',
    });
  }
  if (firstOverdue) {
    requiredActions.push({
      id: 'act-overdue',
      dotClass: 'bg-[#DC2626]',
      bgClass: 'bg-[#FEE2E2]',
      title: `${firstOverdue.invoiceNumber} is overdue`,
      subtitle: `${formatNaira(firstOverdue.amount)} · 7 days late`,
      href: '/principals/obligations',
    });
  }
  if (pendingAgreement) {
    requiredActions.push({
      id: 'act-agreement',
      dotClass: 'bg-[#2563EB]',
      bgClass: 'bg-[#DBEAFE]',
      title: 'Accept the amended Principal Participation Agreement',
      subtitle: 'Needed to keep confirming invoices',
      href: '/principals/documents',
    });
  }

  return (
    <div className="animate-smart-ease-out space-y-5">
      {/* Hero Banner */}
      <section className="bg-portal-hero rounded-2xl px-6 py-6 text-white shadow-[0_6px_20px_rgba(13,34,66,0.14)] sm:px-7">
        <p className="text-xs font-medium text-white/70">Waiting for you</p>
        <h2 className="font-grotesk mt-1 text-2xl leading-tight font-semibold tracking-[-0.02em] sm:text-[28px]">
          {pendingInvoices.length} {pendingInvoices.length === 1 ? 'invoice' : 'invoices'} to
          confirm
        </h2>
        <p className="mt-1.5 text-xs leading-5 text-[#34D399]">
          Principal acknowledgement is required before an invoice may qualify for financing. Please
          check each one in full.
        </p>

        <div className="mt-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="grid grid-cols-2 gap-x-8 gap-y-3 sm:flex sm:flex-wrap sm:items-center sm:gap-9">
            <div>
              <p className="font-mono text-base font-bold text-white">{pendingInvoices.length}</p>
              <p className="text-[11px] text-white/70">To confirm</p>
            </div>
            <div>
              <p className="font-mono text-base font-bold text-white">
                {formatNaira(dueSoonTotal)}
              </p>
              <p className="text-[11px] text-white/70">Due soon</p>
            </div>
            <div>
              <p className="font-mono text-base font-bold text-white">
                {formatNaira(overdueTotal)}
              </p>
              <p className="text-[11px] text-white/70">Overdue</p>
            </div>
            <div>
              <p className="font-mono text-base font-bold text-white">{onTimeRate}%</p>
              <p className="text-[11px] text-white/70">On-time record</p>
            </div>
          </div>

          <Link
            href="/principals/to-confirm"
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-white px-5 text-[13px] font-bold text-[#0B1526] shadow-sm transition-colors hover:bg-slate-100"
          >
            Review invoices
          </Link>
        </div>
      </section>

      {/* Overdue Alert Banner */}
      {firstOverdue && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#F5C2C7] bg-[#FDF2F2] px-5 py-3.5 sm:flex-row sm:items-center dark:border-red-900/50 dark:bg-red-950/30">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xs leading-5">
            <span className="font-bold whitespace-nowrap text-[#DC2626] dark:text-red-400">
              {firstOverdue.invoiceNumber} is 7 days overdue
            </span>
            <span className="text-[#334155] dark:text-slate-300">
              {formatNaira(firstOverdue.amount)} was due on {firstOverdue.dueDate}. Financing
              repayment has a seven-calendar-day grace period. Any default charges depend on the
              financing agreement. Follow the approved payment instructions.
            </span>
          </div>
          <Link
            href="/principals/obligations"
            className="shrink-0 text-xs font-bold whitespace-nowrap text-[#DC2626] hover:underline dark:text-red-400"
          >
            Pay now →
          </Link>
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Line / Area Chart */}
        <div className={cn(PORTAL_CARD, 'relative h-[260px] w-full lg:col-span-7')}>
          <div className="flex items-start justify-between px-5 pt-4">
            <h3 className={PORTAL_CARD_TITLE}>Invoice value confirmed</h3>
            <span className="font-mono text-xs font-bold text-[#0B1526] dark:text-white">
              {monthlyConfirmedLabel}
            </span>
          </div>

          <div className="absolute top-[74px] right-8 left-8 h-[136px]">
            <div
              aria-hidden
              className="absolute inset-x-0 top-0 h-px bg-[#EBF0F7] dark:bg-slate-800"
            />
            <div
              aria-hidden
              className="absolute inset-x-0 top-1/2 h-px bg-[#EBF0F7] dark:bg-slate-800"
            />
            <div
              aria-hidden
              className="absolute inset-x-0 bottom-0 h-px bg-[#EBF0F7] dark:bg-slate-800"
            />

            {totalInvoicesCount > 0 ? (
              <>
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 size-full overflow-visible"
                  role="img"
                  aria-label="Invoice value confirmed over the last 8 months"
                >
                  <defs>
                    <linearGradient id="principal-confirmed-area" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#CBD5E1" stopOpacity="0.65" />
                      <stop offset="100%" stopColor="#F1F5F9" stopOpacity="0.2" />
                    </linearGradient>
                  </defs>
                  <polygon points={areaPoints} fill="url(#principal-confirmed-area)" />
                  <polyline
                    points={linePoints}
                    fill="none"
                    stroke="#0D2242"
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
                <span
                  aria-hidden
                  className="absolute size-[11px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-[#0D2242] bg-white"
                  style={{ left: `${lastCoord.x}%`, top: `${lastCoord.y}%` }}
                />
              </>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-[#94A3B8]">
                No confirmed invoices yet
              </div>
            )}
          </div>

          <div className="absolute right-8 bottom-3 left-8 flex justify-between text-[11px] text-[#94A3B8]">
            {INVOICE_VALUE_TREND.map((pt) => (
              <span key={pt.month}>{pt.month}</span>
            ))}
          </div>
        </div>

        {/* Donut Chart */}
        <div className={cn(PORTAL_CARD, 'relative h-[260px] w-full lg:col-span-5')}>
          <div className="px-5 pt-4">
            <h3 className={PORTAL_CARD_TITLE}>Your invoices</h3>
          </div>

          <div className="mt-5 flex items-center gap-6 px-5">
            <div className="relative size-[104px] shrink-0">
              <svg viewBox="0 0 90 90" className="size-full -rotate-90" aria-hidden="true">
                <circle
                  cx="45"
                  cy="45"
                  r={DONUT_RADIUS}
                  fill="none"
                  stroke="#EEF1F6"
                  strokeWidth={DONUT_STROKE}
                />
                {totalInvoicesCount > 0 &&
                  arcs.map(
                    (a) =>
                      a.count > 0 && (
                        <circle
                          key={a.label}
                          cx="45"
                          cy="45"
                          r={DONUT_RADIUS}
                          fill="none"
                          stroke={a.color}
                          strokeWidth={DONUT_STROKE}
                          strokeDasharray={a.dash}
                          strokeDashoffset={a.offset}
                        />
                      ),
                  )}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-grotesk text-xl leading-5 font-bold text-[#0B1526] dark:text-white">
                  {totalInvoicesCount}
                </span>
                <span className="text-[10px] leading-3 text-[#94A3B8]">invoices</span>
              </div>
            </div>

            <ul className="flex flex-1 flex-col gap-2.5">
              {slices.map((s) => (
                <li key={s.label} className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: s.color }}
                    />
                    <span className="truncate text-xs text-[#64748B] dark:text-slate-400">
                      {s.label}
                    </span>
                  </span>
                  <span className="text-xs font-bold text-[#0B1526] dark:text-white">
                    {s.count}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Two-Column Section */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          {/* Needs your confirmation */}
          <section className={cn(PORTAL_CARD, 'overflow-hidden')}>
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
              <h3 className={PORTAL_CARD_TITLE}>Needs your confirmation</h3>
              <Link
                href="/principals/to-confirm"
                className="text-xs font-semibold text-[#0B1526] hover:underline dark:text-slate-300"
              >
                View all →
              </Link>
            </div>
            {pendingInvoices.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-[#64748B]">
                All caught up — no invoices waiting for your confirmation.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {pendingInvoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between gap-4 px-5 py-3.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <VendorAvatar initials={inv.vendorInitials} tone={inv.vendorTone} />
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-bold text-[#0B1526] dark:text-white">
                          <span className="font-mono">{inv.invoiceNumber}</span> ·{' '}
                          <span className="font-mono">{formatNaira(inv.amount)}</span>
                        </p>
                        <p className="truncate text-[11.5px] text-[#64748B] dark:text-slate-400">
                          {inv.vendorName} · waiting {inv.waitingDays} days · {inv.remindersSent}{' '}
                          {inv.remindersSent === 1 ? 'reminder' : 'reminders'} sent
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReviewing(inv)}
                      className="shrink-0 cursor-pointer rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0B1526] transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      Review
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Payments due soon */}
          <section className={cn(PORTAL_CARD, 'overflow-hidden')}>
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
              <h3 className={PORTAL_CARD_TITLE}>Payments due soon</h3>
              <Link
                href="/principals/obligations"
                className="text-xs font-semibold text-[#0B1526] hover:underline dark:text-slate-300"
              >
                All obligations →
              </Link>
            </div>
            {dueSoonObligations.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-[#64748B]">
                No upcoming payments due in the next 30 days.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {dueSoonObligations.map((obl) => (
                  <div
                    key={obl.id}
                    className="flex items-center justify-between gap-4 px-5 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-bold text-[#0B1526] dark:text-white">
                        <span className="font-mono">{obl.invoiceNumber}</span> ·{' '}
                        <span className="font-mono">{formatNaira(obl.amount)}</span>
                      </p>
                      <p className="truncate text-[11.5px] text-[#64748B] dark:text-slate-400">
                        {obl.vendorName} · due {obl.dueDate} · {obl.daysLabel}
                      </p>
                    </div>
                    <StatusPill label="Due soon" tone="amber" />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column */}
        <div className="space-y-5 lg:col-span-4">
          {/* Required actions */}
          <section className={cn(PORTAL_CARD, 'overflow-hidden')}>
            <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
              <h3 className={PORTAL_CARD_TITLE}>Required actions</h3>
            </div>
            {requiredActions.length === 0 ? (
              <div className="px-5 py-6 text-xs text-[#64748B]">
                No pending actions right now.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {requiredActions.map((act) => (
                  <Link
                    key={act.id}
                    href={act.href}
                    className="flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <span
                      className={cn(
                        'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg',
                        act.bgClass,
                      )}
                    >
                      <span className={cn('h-2 w-2 rounded-full', act.dotClass)} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[12.5px] leading-snug font-semibold text-[#0B1526] dark:text-white">
                        {act.title}
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-[#64748B] dark:text-slate-400">
                        {act.subtitle}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Your payment record */}
          <section className={cn(PORTAL_CARD, 'p-5')}>
            <h3 className={PORTAL_CARD_TITLE}>Your payment record</h3>
            <p className="mt-3 text-[13px] font-bold text-[#0B1526] dark:text-white">
              {onTimeRate}% paid on time
            </p>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#64748B] dark:text-slate-400">
              Payment performance may inform risk assessment; financing rates are determined under
              the approved financing policy.
            </p>
          </section>
        </div>
      </div>

      <InvoiceReviewModal invoice={reviewing} onClose={() => setReviewing(null)} />
    </div>
  );
}
