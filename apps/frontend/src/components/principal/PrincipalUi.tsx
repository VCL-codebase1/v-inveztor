'use client';

import { useState, type ReactNode } from 'react';
import { Modal } from '@/components/portal/ui/Modal';
import { toast } from '@/lib/portal/toast';
import { usePrincipalPortal } from '@/lib/principal-portal/store';
import type { PrincipalPendingInvoice } from '@/lib/principal-portal/types';
import { cn } from '@/lib/cn';

export function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

export function PrincipalHeroBanner({
  title,
  subtitle,
  pills,
  icon,
}: {
  title: string;
  subtitle: string;
  pills: string[];
  icon: ReactNode;
}) {
  return (
    <section className="bg-portal-hero flex items-center justify-between gap-4 rounded-2xl px-6 py-6 text-white shadow-[0_4px_16px_rgba(13,34,66,0.12)] sm:px-7">
      <div className="min-w-0">
        <h2 className="font-grotesk text-xl leading-7 font-semibold tracking-[-0.01em] sm:text-[22px]">
          {title}
        </h2>
        <p className="mt-1 text-[13px] leading-5 text-white/75">{subtitle}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {pills.map((pill) => (
            <span
              key={pill}
              className="inline-flex h-7 items-center rounded-full border border-white/15 bg-white/10 px-3 text-[11.5px] font-medium text-white/95"
            >
              {pill}
            </span>
          ))}
        </div>
      </div>
      <div
        aria-hidden="true"
        className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-[#60A5FA] sm:flex"
      >
        {icon}
      </div>
    </section>
  );
}

const TONE_MAP = {
  cyan: 'bg-[#E0F5FA] text-[#0E7490] dark:bg-cyan-950/60 dark:text-cyan-300',
  green: 'bg-[#E1F5EA] text-[#15803D] dark:bg-emerald-950/60 dark:text-emerald-300',
  amber: 'bg-[#FEF3C7] text-[#B45309] dark:bg-amber-950/60 dark:text-amber-300',
  purple: 'bg-[#F3E8FF] text-[#7E22CE] dark:bg-purple-950/60 dark:text-purple-300',
  blue: 'bg-[#E8F1FD] text-[#1D4ED8] dark:bg-blue-950/60 dark:text-blue-300',
};

export function VendorAvatar({
  initials,
  tone = 'cyan',
}: {
  initials: string;
  tone?: keyof typeof TONE_MAP;
}) {
  return (
    <span
      className={cn(
        'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10.5px] font-bold',
        TONE_MAP[tone],
      )}
    >
      {initials}
    </span>
  );
}

type StatusTone = 'green' | 'amber' | 'red' | 'slate';

const STATUS_STYLE: Record<StatusTone, string> = {
  green: 'bg-[#E1F5EA] text-[#15803D] dark:bg-emerald-950/60 dark:text-emerald-300',
  amber: 'bg-[#FEF3C7] text-[#B45309] dark:bg-amber-950/60 dark:text-amber-300',
  red: 'bg-[#FEE2E2] text-[#DC2626] dark:bg-red-950/60 dark:text-red-300',
  slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
};

const DOT_STYLE: Record<StatusTone, string> = {
  green: 'bg-[#16A34A]',
  amber: 'bg-[#D97706]',
  red: 'bg-[#DC2626]',
  slate: 'bg-slate-400',
};

export function StatusPill({ label, tone }: { label: string; tone: StatusTone }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] leading-none font-semibold whitespace-nowrap',
        STATUS_STYLE[tone],
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', DOT_STYLE[tone])} aria-hidden="true" />
      {label}
    </span>
  );
}

export function FilterPillBar<T extends string>({
  items,
  value,
  onChange,
}: {
  items: { id: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={cn(
              'h-8 cursor-pointer rounded-full px-4 text-[12px] font-semibold transition-colors',
              active
                ? 'bg-portal-navy text-white'
                : 'border border-[#E2E8F0] bg-white text-[#475569] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800',
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

export function InvoiceReviewModal({
  invoice,
  onClose,
}: {
  invoice: PrincipalPendingInvoice | null;
  onClose: () => void;
}) {
  const { confirmInvoice, askClarification, rejectInvoice } = usePrincipalPortal();
  const [mode, setMode] = useState<'review' | 'clarify' | 'reject'>('review');
  const [note, setNote] = useState('');

  if (!invoice) return null;

  const resetAndClose = () => {
    setMode('review');
    setNote('');
    onClose();
  };

  const handleConfirm = () => {
    confirmInvoice(invoice.id);
    toast.success(`${invoice.invoiceNumber} confirmed (100%)`);
    resetAndClose();
  };

  const handleClarify = () => {
    if (!note.trim()) {
      toast.error('Please enter what you need clarified.');
      return;
    }
    askClarification(invoice.id, note);
    toast.info(`Clarification requested on ${invoice.invoiceNumber}`);
    resetAndClose();
  };

  const handleReject = () => {
    if (!note.trim()) {
      toast.error('Please provide a reason for rejecting this invoice.');
      return;
    }
    rejectInvoice(invoice.id, note);
    toast.info(`${invoice.invoiceNumber} rejected and blocked from financing`);
    resetAndClose();
  };

  return (
    <Modal
      open={Boolean(invoice)}
      onClose={resetAndClose}
      title={`Review ${invoice.invoiceNumber}`}
      width={540}
    >
      <div className="space-y-4">
        <p className="text-xs text-[#64748B] dark:text-slate-400">
          {invoice.vendorName} · 100% principal confirmation required
        </p>
        <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E6EAF2] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-950/60">
          <div>
            <p className="text-[11px] font-medium text-[#64748B]">Invoice amount</p>
            <p className="font-mono text-base font-bold text-[#0B1526] dark:text-white">
              {formatNaira(invoice.amount)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#64748B]">Due date</p>
            <p className="text-sm font-semibold text-[#0B1526] dark:text-white">
              {invoice.dueDate}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#64748B]">Purchase order</p>
            <p className="font-mono text-xs font-semibold text-[#0B1526] dark:text-white">
              {invoice.poNumber}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#64748B]">Delivery note</p>
            <p className="font-mono text-xs font-semibold text-[#0B1526] dark:text-white">
              {invoice.deliveryNoteRef}
            </p>
          </div>
          <div className="col-span-2">
            <p className="text-[11px] font-medium text-[#64748B]">Description</p>
            <p className="text-xs text-[#334155] dark:text-slate-300">{invoice.description}</p>
          </div>
        </div>

        {mode === 'review' ? (
          <>
            <p className="text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
              Confirming acknowledges 100% of this invoice and schedules it for your payment
              obligations on {invoice.dueDate}. Rejecting blocks it from financing review.
            </p>
            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMode('reject')}
                className="cursor-pointer rounded-xl border border-red-200 px-3.5 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-50 dark:border-red-900/50 dark:hover:bg-red-950/30"
              >
                Reject
              </button>
              <button
                type="button"
                onClick={() => setMode('clarify')}
                className="cursor-pointer rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#0B1526] hover:bg-slate-50 dark:border-slate-700 dark:text-white dark:hover:bg-slate-800"
              >
                Ask clarification
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className="shadow-btn-glow cursor-pointer rounded-xl bg-portal-navy px-4 py-2 text-xs font-bold text-white"
              >
                Confirm 100%
              </button>
            </div>
          </>
        ) : (
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-[#0B1526] dark:text-white">
              {mode === 'clarify' ? 'What needs clarification?' : 'Reason for rejection'}
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  mode === 'clarify'
                    ? 'e.g. Please attach the signed goods received note...'
                    : 'e.g. The amount differs from the purchase order'
                }
                className="mt-1.5 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0B1526] outline-none focus:border-portal-navy dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setMode('review');
                  setNote('');
                }}
                className="cursor-pointer rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#475569] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                Back
              </button>
              <button
                type="button"
                onClick={mode === 'clarify' ? handleClarify : handleReject}
                className={cn(
                  'cursor-pointer rounded-xl px-4 py-2 text-xs font-bold text-white',
                  mode === 'reject' ? 'bg-[#DC2626]' : 'bg-portal-navy',
                )}
              >
                {mode === 'clarify' ? 'Send request' : 'Confirm rejection'}
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
