'use client';

import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { Modal } from '@/components/portal/ui/Modal';
import { SliderProgressBar } from '@/components/portal/SliderProgressBar';
import {
  DIALOG_BTN,
  DIALOG_BTN_OUTLINE,
  DIALOG_BTN_PRIMARY,
  DIALOG_INPUT,
  DialogField,
  DialogTextField,
  DialogTitle,
} from '@/components/portal/ui/dialog';
import { PLATFORM_COMPANIES, PRINCIPAL_DIRECTORY } from '@/lib/vendor-portal/mock-data';
import { toast } from '@/lib/portal/toast';
import { vendorPortalActions } from '@/lib/vendor-portal/store';
import type { PrincipalContact, PrincipalItem, PrincipalStatus } from '@/lib/vendor-portal/types';
import { cn } from '@/lib/cn';
import { FileRow, FORM_INPUT, SelectField, SpinGlyph } from './PrincipalFormParts';

interface AddPrincipalModalProps {
  open: boolean;
  existing: PrincipalItem[];
  onClose: () => void;
}

type Stage =
  'lookup' | 'listed' | 'on_platform' | 'not_approved' | 'not_found' | 'details' | 'review';

type Pill = 'approved' | 'not_approved' | 'under_review' | 'invited';

interface Match {
  name: string;
  rcNumber: string;
  sector: string;
  pill: Pill;
}

interface ContactDraft extends PrincipalContact {
  phone: string;
}

const CONTACT_ROLES = ['Procurement officer', 'Accounts payable', 'Finance manager'] as const;
const PAYMENT_TIMES = ['30 days', '45 days', '60 days', '90 days'] as const;
const MIN_TRADES = 3;
const MAX_CONTACTS = 4;

const TRADE_DOCS = [
  { key: 'invoice', label: 'Invoice' },
  { key: 'po', label: 'Purchase order (PO)' },
  { key: 'delivery', label: 'Delivery note' },
  { key: 'bank', label: 'Reconciled bank statement' },
] as const;

type DocKey = (typeof TRADE_DOCS)[number]['key'];

interface TradeDraft {
  id: number;
  docs: Record<DocKey, File | null>;
}

const emptyTrade = (id: number): TradeDraft => ({
  id,
  docs: { invoice: null, po: null, delivery: null, bank: null },
});

const emptyContact = (role: string): ContactDraft => ({ role, name: '', email: '', phone: '' });

const BTN = 'w-auto flex-1 sm:w-[190px] sm:flex-none';
const SECTION_CARD = 'rounded-[14px] border border-[#2F3548] p-4 sm:p-5';
const GHOST_ADD =
  'flex h-[44px] w-full cursor-pointer items-center justify-center rounded-[10px] border border-dashed border-[#2F3548] text-[14px] font-medium text-[#0B1526] transition-colors hover:bg-[#F1F4FB] dark:text-white';

/** Lower-case, strip a leading "RC" and any punctuation so "RC 100005" matches "rc100005" and "100005". */
const normalize = (v: string) =>
  v
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/^rc/, '');

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase();

const pillFor = (status: PrincipalStatus): Pill =>
  status === 'approved'
    ? 'approved'
    : status === 'invited'
      ? 'invited'
      : status === 'rejected'
        ? 'not_approved'
        : 'under_review';

const PILL_STYLES: Record<Pill, { label: string; box: string; dot: string }> = {
  approved: { label: 'Approved', box: 'bg-[#DCFCE7] text-[#16A34A]', dot: 'bg-[#16A34A]' },
  not_approved: { label: 'Not approved', box: 'bg-[#FDD9DB] text-[#D3192C]', dot: 'bg-[#D3192C]' },
  under_review: { label: 'Under review', box: 'bg-[#E3EAF6] text-[#0D2242]', dot: 'bg-[#0D2242]' },
  invited: { label: 'Invited', box: 'bg-[#E3EAF6] text-[#0D2242]', dot: 'bg-[#0D2242]' },
};

function MatchCard({ match }: { match: Match }) {
  const pill = PILL_STYLES[match.pill];
  return (
    <div className="flex items-center gap-3 rounded-[10px] border border-[#2F3548] px-3 py-3 sm:px-[14px]">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#F5E6D3] text-[12px] font-bold text-[#0B1526]">
        {initialsOf(match.name)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-jakarta truncate text-[14px] leading-5 font-semibold text-[#0B1526] dark:text-white">
          {match.name}
        </p>
        <p className="font-jakarta truncate text-[12px] leading-4 text-[#8C9097]">
          {[match.rcNumber, match.sector].filter(Boolean).join(' · ')}
        </p>
      </div>
      <span
        className={cn(
          'font-jakarta inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold',
          pill.box,
        )}
      >
        <span className={cn('size-1.5 rounded-full', pill.dot)} />
        {pill.label}
      </span>
    </div>
  );
}

function Footer({
  secondary = 'Cancel',
  primary,
  onSecondary,
  className,
}: {
  secondary?: string;
  primary: string;
  onSecondary: () => void;
  className?: string;
}) {
  return (
    <div className={cn('mt-6 flex justify-end gap-3 sm:gap-[22px]', className)}>
      <button
        type="button"
        onClick={onSecondary}
        className={cn(DIALOG_BTN, DIALOG_BTN_OUTLINE, BTN)}
      >
        {secondary}
      </button>
      <button type="submit" className={cn(DIALOG_BTN, DIALOG_BTN_PRIMARY, BTN)}>
        {primary}
      </button>
    </div>
  );
}

function BodyText({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        'font-jakarta text-[15px] leading-[22px] text-[#9AA0A8] sm:text-[16px]',
        className,
      )}
    >
      {children}
    </p>
  );
}

function SummaryItem({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="min-w-0">
      <p className="font-jakarta text-[15px] leading-5 text-[#8C9097] sm:text-[16px]">{label}</p>
      <p className="font-jakarta truncate text-[17px] leading-6 font-bold text-[#0B1526] sm:text-[18px] dark:text-white">
        {value || '—'}
      </p>
      {sub ? (
        <p className="font-jakarta truncate text-[13px] leading-4 text-[#64748B]">{sub}</p>
      ) : null}
    </div>
  );
}

export function AddPrincipalModal({ open, existing, onClose }: AddPrincipalModalProps) {
  const [stage, setStage] = useState<Stage>('lookup');
  const [error, setError] = useState<string | null>(null);
  const [match, setMatch] = useState<Match | null>(null);

  const [companyName, setCompanyName] = useState('');
  const [rcNumber, setRcNumber] = useState('');

  const [contacts, setContacts] = useState<ContactDraft[]>(() => [
    emptyContact(CONTACT_ROLES[0]),
    emptyContact(CONTACT_ROLES[1]),
  ]);
  const [transactions, setTransactions] = useState('');
  const [paymentTime, setPaymentTime] = useState<string>(PAYMENT_TIMES[0]);
  const [trades, setTrades] = useState<TradeDraft[]>(() => [
    emptyTrade(1),
    emptyTrade(2),
    emptyTrade(3),
  ]);
  const [confirmed, setConfirmed] = useState(false);

  const transactionsId = useId();
  const confirmId = useId();

  function reset() {
    setStage('lookup');
    setError(null);
    setMatch(null);
    setCompanyName('');
    setRcNumber('');
    setContacts([emptyContact(CONTACT_ROLES[0]), emptyContact(CONTACT_ROLES[1])]);
    setTransactions('');
    setPaymentTime(PAYMENT_TIMES[0]);
    setTrades([emptyTrade(1), emptyTrade(2), emptyTrade(3)]);
    setConfirmed(false);
  }

  function close() {
    reset();
    onClose();
  }

  function clearError() {
    setError(null);
  }

  /* ------------------------------- lookup ------------------------------- */

  function handleCheck(e: FormEvent) {
    e.preventDefault();
    const name = companyName.trim();
    if (!name) {
      setError('Enter the company name');
      return;
    }
    setError(null);

    const nameKey = normalize(name);
    const rcKey = normalize(rcNumber);
    const matches = (c: { name: string; rcNumber?: string }) =>
      normalize(c.name) === nameKey ||
      (rcKey !== '' && !!c.rcNumber && normalize(c.rcNumber) === rcKey);

    const listed = existing.find(matches);
    if (listed) {
      setMatch({
        name: listed.name,
        rcNumber: listed.rcNumber ?? '',
        sector: listed.sector ?? '',
        pill: pillFor(listed.status),
      });
      setStage('listed');
      return;
    }

    const platform = PLATFORM_COMPANIES.find(matches);
    if (platform) {
      setMatch({
        name: platform.name,
        rcNumber: platform.rcNumber,
        sector: platform.sector,
        pill: platform.approved ? 'approved' : 'not_approved',
      });
      setStage(platform.approved ? 'on_platform' : 'not_approved');
      return;
    }

    setStage('not_found');
  }

  /** "Already on the platform": link the approved company to this vendor's list. */
  function handleLinkExisting() {
    if (match) {
      const known = PRINCIPAL_DIRECTORY.find((p) => p.name === match.name);
      vendorPortalActions.addPrincipal(
        known
          ? { ...known, status: 'approved' }
          : {
              name: match.name,
              rcNumber: match.rcNumber,
              sector: match.sector,
              tradesCount: 0,
              status: 'approved',
            },
      );
      toast.success('Principal added successfully');
    }
    close();
  }

  /* ------------------------------- details ------------------------------ */

  function updateContact(index: number, patch: Partial<ContactDraft>) {
    setContacts((prev) => prev.map((c, i) => (i === index ? { ...c, ...patch } : c)));
    clearError();
  }

  function updateTradeDoc(tradeId: number, key: DocKey, file: File | null) {
    setTrades((prev) =>
      prev.map((t) => (t.id === tradeId ? { ...t, docs: { ...t.docs, [key]: file } } : t)),
    );
    clearError();
  }

  const documentedTrades = trades.filter((t) => Object.values(t.docs).some(Boolean)).length;

  function handleDetails(e: FormEvent) {
    e.preventDefault();
    const required = contacts.slice(0, 2);
    for (const c of required) {
      if (!c.name.trim()) {
        setError(`Enter the full name of the ${c.role.toLowerCase()}`);
        return;
      }
      if (!/^\S+@\S+\.\S+$/.test(c.email.trim())) {
        setError(`Enter a valid work email for the ${c.role.toLowerCase()}`);
        return;
      }
    }
    for (const c of contacts.slice(2)) {
      if (c.email.trim() && !/^\S+@\S+\.\S+$/.test(c.email.trim())) {
        setError(`Enter a valid work email for the ${c.role.toLowerCase()}`);
        return;
      }
    }
    const count = Number(transactions);
    if (transactions.trim() === '' || !Number.isFinite(count) || count < 0) {
      setError('Enter how many successful transactions you have had with them');
      return;
    }
    if (count < MIN_TRADES) {
      setError(`Principals need at least ${MIN_TRADES} successful transactions with you`);
      return;
    }
    if (documentedTrades < MIN_TRADES) {
      setError(`Upload proof for at least ${MIN_TRADES} past trades`);
      return;
    }
    setError(null);
    setStage('review');
  }

  /* ------------------------------- review ------------------------------- */

  const filledContacts = contacts.filter((c) => c.name.trim() || c.email.trim());

  function handleSend(e: FormEvent) {
    e.preventDefault();
    if (!confirmed) {
      setError('Please confirm the details before sending');
      return;
    }
    vendorPortalActions.addPrincipal({
      name: companyName.trim(),
      rcNumber: rcNumber.trim() || undefined,
      email: filledContacts[0]?.email.trim(),
      contacts: filledContacts.map((c) => ({
        role: c.role,
        name: c.name.trim(),
        email: c.email.trim(),
        phone: c.phone.trim() || undefined,
      })),
      tradesCount: Number(transactions),
      usualPaymentTerms: paymentTime,
      status: 'invited',
      inviteSentAt: new Date().toISOString(),
    });
    toast.success('Invite sent successfully');
    close();
  }

  /* -------------------------------- render ------------------------------ */

  const alert = error ? (
    <p
      role="alert"
      className="font-jakarta mt-4 flex min-h-[35px] items-center rounded-[7px] bg-[#FCD5D2] px-[10px] py-1.5 text-[12.5px] leading-4 font-bold text-[#C41E1E]"
    >
      {error}
    </p>
  ) : null;

  const titles: Record<Stage, string> = {
    lookup: 'Add a principal',
    listed: 'Already on your list',
    on_platform: 'Already on the platform',
    not_approved: 'Not approved',
    not_found: 'Not on the platform yet',
    details: 'Add a principal',
    review: 'Review & send',
  };

  const lookupFields = (
    <>
      <DialogTextField
        label="Company name"
        value={companyName}
        onChange={(v) => {
          setCompanyName(v);
          clearError();
        }}
        placeholder="Enter company name"
        autoFocus={stage === 'lookup'}
        readOnly={stage === 'details'}
        inputClassName={cn(stage === 'details' && cn(FORM_INPUT, 'cursor-default'))}
      />
      <DialogTextField
        label={
          <>
            CAC registration number <span className="font-normal text-[#8C9097]">(Optional)</span>
          </>
        }
        value={rcNumber}
        onChange={(v) => {
          setRcNumber(v);
          clearError();
        }}
        placeholder="e.g. RC v123456"
        readOnly={stage === 'details'}
        inputClassName={cn(stage === 'details' && cn(FORM_INPUT, 'cursor-default'))}
      />
    </>
  );

  let body: ReactNode;

  switch (stage) {
    case 'lookup':
      body = (
        <form onSubmit={handleCheck} noValidate>
          <BodyText className="max-w-[500px] text-[#727272]">
            Enter the company name. If you have their CAC number, add it too. We check whether they
            are already on the platform.
          </BodyText>
          <div className="mt-6 flex flex-col gap-[14px]">{lookupFields}</div>
          {alert}
          <Footer primary="Check platform" onSecondary={close} />
        </form>
      );
      break;

    case 'listed':
    case 'on_platform':
    case 'not_approved':
      body = (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (stage === 'on_platform') handleLinkExisting();
            else close();
          }}
        >
          {match ? <MatchCard match={match} /> : null}
          <BodyText className="mt-4">
            {stage === 'listed'
              ? 'You already work with this principal. You can raise invoices against them from the Invoices page.'
              : stage === 'on_platform'
                ? 'This principal is already on the platform. You can raise invoices against them from the Invoices page.'
                : 'This company is not eligible to be a principal on the platform, so it cannot be linked to your invoices. Contact support if you think this is a mistake.'}
          </BodyText>
          <Footer primary="Go to principals" onSecondary={close} />
        </form>
      );
      break;

    case 'not_found':
      body = (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setStage('details');
          }}
        >
          <p className="font-jakarta rounded-[8px] bg-[#FFF1C2] px-4 py-3 text-[15px] leading-[22px] text-[#8A5A00]">
            <strong className="font-bold text-[#B06000]">{companyName.trim()}</strong> is not
            registered as a principal. Invite them to join.
          </p>
          <BodyText className="mt-4">
            If you invite them, we email your contacts at the company and wait for compliance
            approval. You can raise invoices against them only after they are approved.
          </BodyText>
          <p className="font-jakarta mt-4 text-[13px] leading-5 font-bold text-[#0B1526] dark:text-white">
            Who can be a principal?
          </p>
          <BodyText className="mt-0.5">
            A blue-chip company with a record of paying on time.
          </BodyText>
          <Footer primary="Invite this principal" onSecondary={close} />
        </form>
      );
      break;

    case 'details':
      body = (
        <form onSubmit={handleDetails} noValidate>
          <BodyText className="max-w-[500px] text-[#727272]">
            Enter the company name. If you have their CAC number, add it too. We check whether they
            are already on the platform.
          </BodyText>
          <div className="mt-6 flex flex-col gap-[14px]">{lookupFields}</div>

          {/* Who should we invite? */}
          <h3 className="font-jakarta mt-7 text-[16px] leading-6 font-bold text-[#0B1526] dark:text-white">
            Who should we invite?
          </h3>
          <BodyText className="mt-1 text-[13.5px] leading-[19px] sm:text-[14px]">
            Add at least two people, for example the procurement officer and someone in accounts
            payable.
          </BodyText>

          <div className="mt-4 flex flex-col gap-4">
            {contacts.map((contact, index) => (
              <fieldset key={index} className={cn(SECTION_CARD, 'flex min-w-0 flex-col gap-3')}>
                <legend className="sr-only">Contact {index + 1}</legend>
                <div className="flex items-center justify-between gap-3">
                  <p className="font-jakarta text-[14px] font-bold text-[#0B1526] dark:text-white">
                    Contact {index + 1}
                  </p>
                  {index >= 2 && (
                    <button
                      type="button"
                      onClick={() => {
                        setContacts((prev) => prev.filter((_, i) => i !== index));
                        clearError();
                      }}
                      className="cursor-pointer text-[13px] font-semibold text-[#C41E1E] hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <SelectField
                  label="Role at the company"
                  value={contact.role}
                  options={CONTACT_ROLES}
                  onChange={(role) => updateContact(index, { role })}
                />
                <DialogTextField
                  label="Full name"
                  value={contact.name}
                  onChange={(name) => updateContact(index, { name })}
                  placeholder="Enter contact person name"
                  inputClassName={FORM_INPUT}
                />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <DialogTextField
                    label="Work email"
                    type="email"
                    value={contact.email}
                    onChange={(email) => updateContact(index, { email })}
                    placeholder="name@company.com"
                    inputClassName={FORM_INPUT}
                  />
                  <DialogTextField
                    label="Phone"
                    type="tel"
                    inputMode="tel"
                    value={contact.phone}
                    onChange={(phone) => updateContact(index, { phone })}
                    placeholder="09100000000"
                    inputClassName={FORM_INPUT}
                  />
                </div>
              </fieldset>
            ))}

            {contacts.length < MAX_CONTACTS && (
              <button
                type="button"
                onClick={() => setContacts((prev) => [...prev, emptyContact(CONTACT_ROLES[2])])}
                className={GHOST_ADD}
              >
                + Add another contact person
              </button>
            )}
          </div>

          {/* Your trading history */}
          <h3 className="font-jakarta mt-8 text-[16px] leading-6 font-bold text-[#0B1526] dark:text-white">
            Your trading history
          </h3>
          <BodyText className="mt-1 text-[13.5px] leading-[19px] sm:text-[14px]">
            Compliance uses this to confirm the relationship is real. Principals must be blue-chip
            with at least {MIN_TRADES} successful transactions with you.
          </BodyText>

          <div className="mt-4 flex flex-col gap-3">
            <DialogField label="Successful transactions with them" htmlFor={transactionsId}>
              <div className="relative">
                <input
                  id={transactionsId}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={transactions}
                  onChange={(e) => {
                    setTransactions(e.target.value);
                    clearError();
                  }}
                  placeholder="0"
                  className={cn(
                    DIALOG_INPUT,
                    FORM_INPUT,
                    'pr-12 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none',
                  )}
                />
                <div className="absolute inset-y-0 right-4 flex flex-col">
                  <button
                    type="button"
                    aria-label="Increase"
                    onClick={() => {
                      setTransactions(String((Number(transactions) || 0) + 1));
                      clearError();
                    }}
                    className="h-1/2 w-5 cursor-pointer"
                  />
                  <button
                    type="button"
                    aria-label="Decrease"
                    onClick={() => {
                      setTransactions(String(Math.max(0, (Number(transactions) || 0) - 1)));
                      clearError();
                    }}
                    className="h-1/2 w-5 cursor-pointer"
                  />
                </div>
                <span
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2"
                >
                  <SpinGlyph />
                </span>
              </div>
            </DialogField>

            <SelectField
              label="Usual payment time"
              value={paymentTime}
              options={PAYMENT_TIMES}
              onChange={(v) => {
                setPaymentTime(v);
                clearError();
              }}
            />
          </div>

          <p className="font-jakarta mt-5 text-[13.6px] leading-5 font-semibold text-[#0B1526] dark:text-slate-200">
            Proof of past trades (invoices, POs or payment records)
          </p>

          <div className="mt-3 flex flex-col gap-4">
            {trades.map((trade, index) => {
              const done = Object.values(trade.docs).filter(Boolean).length;
              return (
                <fieldset
                  key={trade.id}
                  className={cn(SECTION_CARD, 'flex min-w-0 flex-col gap-3')}
                >
                  <legend className="sr-only">Trade {index + 1}</legend>
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-jakarta text-[14px] font-bold text-[#0B1526] dark:text-white">
                      Trade {index + 1}
                    </p>
                    <div className="flex items-center gap-3">
                      <span className="font-jakarta text-[13px] text-[#64748B]">
                        {done} of {TRADE_DOCS.length} documents
                      </span>
                      {index >= MIN_TRADES && (
                        <button
                          type="button"
                          onClick={() => {
                            setTrades((prev) => prev.filter((t) => t.id !== trade.id));
                            clearError();
                          }}
                          className="cursor-pointer text-[13px] font-semibold text-[#C41E1E] hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                  {TRADE_DOCS.map((doc) => (
                    <FileRow
                      key={doc.key}
                      label={doc.label}
                      file={trade.docs[doc.key]}
                      onChange={(file) => updateTradeDoc(trade.id, doc.key, file)}
                    />
                  ))}
                </fieldset>
              );
            })}

            <button
              type="button"
              onClick={() =>
                setTrades((prev) => [
                  ...prev,
                  emptyTrade(Math.max(0, ...prev.map((t) => t.id)) + 1),
                ])
              }
              className={GHOST_ADD}
            >
              + Add another trade
            </button>
          </div>

          {alert}
          <Footer primary="Continue" onSecondary={close} className="mt-6" />
        </form>
      );
      break;

    case 'review':
      body = (
        <form onSubmit={handleSend} noValidate>
          <SliderProgressBar variant="pill" percent={100} className="h-[6.5px]" />

          <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-6 min-[480px]:grid-cols-2">
            <SummaryItem label="Company" value={companyName.trim()} />
            <SummaryItem label="CAC" value={rcNumber.trim()} />
            {filledContacts.map((c, i) => (
              <SummaryItem key={i} label={c.role} value={c.name.trim()} sub={c.email.trim()} />
            ))}
            <SummaryItem label="Trades documented" value={String(documentedTrades)} />
            <SummaryItem label="Terms" value={paymentTime} />
          </div>

          <label
            htmlFor={confirmId}
            className="font-jakarta mt-6 flex cursor-pointer items-start gap-3.5 text-[12.5px] leading-4 text-[#2B2F36] dark:text-slate-300"
          >
            <input
              id={confirmId}
              type="checkbox"
              checked={confirmed}
              onChange={(e) => {
                setConfirmed(e.target.checked);
                clearError();
              }}
              className="mt-[2px] size-4 shrink-0 cursor-pointer accent-[#0E213F]"
            />
            <span>
              I confirm these details are accurate and this person has agreed to be contacted by V-1
              IDF.
            </span>
          </label>

          {alert}
          <Footer primary="Send invitation" onSecondary={close} />
        </form>
      );
      break;
  }

  return (
    <Modal
      open={open}
      onClose={close}
      persistent
      hideClose
      variant="dialog"
      width={656}
      bodyClassName="sm:pb-[34px]"
      title={<DialogTitle>{titles[stage]}</DialogTitle>}
    >
      {body}
    </Modal>
  );
}
