'use client';

import { useState } from 'react';
import { Modal } from '@/components/portal/ui/Modal';
import { PORTAL_CARD, PORTAL_CARD_TITLE } from '@/components/portal/ui/card';
import { toast } from '@/lib/portal/toast';
import { PRINCIPAL_FAQS } from '@/lib/principal-portal/mock-data';
import { usePrincipalPortal } from '@/lib/principal-portal/store';
import { cn } from '@/lib/cn';
import { PrincipalHeroBanner, StatusPill } from './PrincipalUi';

export function PrincipalSupportView() {
  const { tickets, openSupportTicket } = usePrincipalPortal();
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [openFaq, setOpenFaq] = useState<string | null>(null);

  const handleSubmitTicket = () => {
    if (!subject.trim()) {
      toast.error('Please enter a subject for your ticket.');
      return;
    }
    openSupportTicket(subject);
    toast.success('Support ticket opened');
    setSubject('');
    setDetails('');
    setTicketModalOpen(false);
  };

  return (
    <div className="animate-smart-ease-out space-y-5">
      <PrincipalHeroBanner
        title="Help & support"
        subtitle="Answers to common questions, and a real person when you need one."
        pills={['Replies to your email', 'Business days']}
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
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
        }
      />

      {/* Contact & Raise a ticket cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className={cn(PORTAL_CARD, 'border-t-2 border-t-[#0D2242] p-5')}>
          <p className="text-[11.5px] font-medium text-[#64748B]">Email</p>
          <p className="font-mono mt-2 text-sm font-bold text-[#0B1526] dark:text-white">
            support@v1tfp.com
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">Replies to your registered email</p>
        </div>

        <div className={cn(PORTAL_CARD, 'border-t-2 border-t-[#0D2242] p-5')}>
          <p className="text-[11.5px] font-medium text-[#64748B]">Phone</p>
          <p className="font-mono mt-2 text-sm font-bold text-[#0B1526] dark:text-white">
            +234 800 000 0000
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">Business days</p>
        </div>

        <div className={cn(PORTAL_CARD, 'border-t-2 border-t-[#0D2242] p-5')}>
          <p className="text-[11.5px] font-medium text-[#64748B]">Raise a ticket</p>
          <p className="font-mono mt-2 text-sm font-bold text-[#0B1526] dark:text-white">
            Describe your issue
          </p>
          <button
            type="button"
            onClick={() => setTicketModalOpen(true)}
            className="mt-2.5 cursor-pointer rounded-xl bg-portal-navy px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#16305c]"
          >
            Open ticket
          </button>
        </div>
      </div>

      {/* Your tickets */}
      <section className={cn(PORTAL_CARD, 'overflow-hidden')}>
        <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h3 className={PORTAL_CARD_TITLE}>Your tickets</h3>
        </div>
        {tickets.length === 0 ? (
          <div className="px-5 py-8 text-center text-xs text-[#64748B]">
            No support tickets opened yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {tickets.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                <div>
                  <p className="font-mono text-[13px] font-bold text-[#0B1526] dark:text-white">
                    {t.ticketNumber}
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">{t.subject}</p>
                </div>
                <StatusPill
                  label={t.status === 'resolved' ? 'Resolved' : 'Open'}
                  tone={t.status === 'resolved' ? 'green' : 'amber'}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Frequently asked questions */}
      <section className={cn(PORTAL_CARD, 'overflow-hidden')}>
        <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h3 className={PORTAL_CARD_TITLE}>Frequently asked questions</h3>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {PRINCIPAL_FAQS.map((faq) => {
            const expanded = openFaq === faq.question;
            return (
              <div key={faq.question}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(expanded ? null : faq.question)}
                  aria-expanded={expanded}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left text-[13px] font-semibold text-[#0B1526] hover:bg-slate-50/70 dark:text-white dark:hover:bg-slate-800/40"
                >
                  <span>{faq.question}</span>
                  <span className="text-xs text-[#64748B]">{expanded ? '−' : '+'}</span>
                </button>
                {expanded && (
                  <div className="px-5 pb-4 text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <Modal
        open={ticketModalOpen}
        onClose={() => setTicketModalOpen(false)}
        title="Open support ticket"
      >
        <div className="space-y-3">
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            We reply to your registered confirmation email on business days.
          </p>
          <label className="block text-xs font-semibold text-[#0B1526] dark:text-white">
            Subject
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Discrepancy on INV-0052"
              className="mt-1.5 h-10 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#0B1526] outline-none focus:border-portal-navy dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </label>
          <label className="block text-xs font-semibold text-[#0B1526] dark:text-white">
            Details
            <textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Describe what happened..."
              className="mt-1.5 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0B1526] outline-none focus:border-portal-navy dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTicketModalOpen(false)}
              className="cursor-pointer rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#475569]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmitTicket}
              className="cursor-pointer rounded-xl bg-portal-navy px-4 py-2 text-xs font-bold text-white"
            >
              Submit ticket
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
