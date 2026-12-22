"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Modal } from "@/components/portal/ui/Modal";
import { SliderProgressBar } from "@/components/portal/SliderProgressBar";
import {
  DIALOG_BTN as BTN_BASE,
  DIALOG_INPUT as INPUT,
  DialogField as Field,
  DialogTextField as TextField,
} from "@/components/portal/ui/dialog";
import { PRINCIPAL_DIRECTORY } from "@/lib/vendor-portal/mock-data";
import { toast } from "@/lib/portal/toast";
import { vendorPortalActions } from "@/lib/vendor-portal/store";
import type { PrincipalItem } from "@/lib/vendor-portal/types";
import { cn } from "@/lib/cn";

interface AddPrincipalModalProps {
  open: boolean;
  existing: PrincipalItem[];
  onClose: () => void;
}

type Step = 1 | 2 | 3 | 4;

const TITLES: Record<Step, string> = {
  1: "Add a principal",
  2: "Who should we invite?",
  3: "Your trading history",
  4: "Review & send",
};

const DESCRIPTIONS: Record<Step, string | null> = {
  1: "Enter the company's CAC number and we'll check whether it's already on the platform.",
  2: "This person will confirm your invoices. They get an email to activate an account and complete their own verification. You won't see their documents.",
  3: "Compliance uses this to confirm the relationship is real. Principals must be blue-chip with at least 3 successful transactions with you.",
  4: null,
};

const PAYMENT_TERMS = ["30 days", "60 days", "90 days"] as const;

/** Stacked up/down caret used on the number and select fields. */
function SpinGlyph() {
  return (
    <svg width="27" height="38" viewBox="0 0 27 38" fill="none" aria-hidden>
      <path d="M13.5 1.5 25 16H2L13.5 1.5Z" fill="#0A0A0A" stroke="#0A0A0A" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M13.5 36.5 2 22h23L13.5 36.5Z" fill="#0A0A0A" stroke="#0A0A0A" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

function CheckGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 14 14" fill="none" aria-hidden>
      <path d="m2.5 7.3 3 3L11.5 3.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TermsSelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  return (
    <Field label="Usual payment terms" htmlFor={id}>
      <div ref={wrapRef} className="relative">
        <button
          id={id}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className={cn(INPUT, "flex cursor-pointer items-center justify-between text-left text-[#0B1526]")}
        >
          <span>{value}</span>
          <span className="pr-[22px]">
            <SpinGlyph />
          </span>
        </button>

        {open && (
          <ul
            role="listbox"
            className="absolute top-0 left-0 z-10 w-[528px] max-w-full rounded-[11px] border border-[#2F3548] bg-white px-[11px] pt-[20px] pb-[23px] shadow-[0_12px_30px_-8px_rgba(13,34,66,0.35)]"
          >
            {PAYMENT_TERMS.map((term) => {
              const selected = term === value;
              return (
                <li key={term} role="option" aria-selected={selected}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(term);
                      setOpen(false);
                    }}
                    className={cn(
                      "flex h-[27px] w-full cursor-pointer items-center rounded-[7px] pl-[11px] text-left text-[16.5px] font-medium",
                      selected ? "relative -my-[2.5px] h-8 bg-[#0E213F] text-white" : "text-[#0B1526] hover:bg-[#F1F4FB]",
                    )}
                  >
                    <span className="inline-flex w-[30px] justify-start">{selected && <CheckGlyph />}</span>
                    {term}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Field>
  );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[17.3px] leading-5 text-[#8C9097]">{label}</p>
      <p className="truncate text-[18.5px] leading-6 font-bold text-[#0B1526] dark:text-white">
        {value || "—"}
      </p>
    </div>
  );
}

export function AddPrincipalModal({ open, existing, onClose }: AddPrincipalModalProps) {
  const [step, setStep] = useState<Step>(1);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [companyName, setCompanyName] = useState("");
  const [rcNumber, setRcNumber] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactRole, setContactRole] = useState("");
  const [trades, setTrades] = useState("");
  const [terms, setTerms] = useState<string>("30 days");
  const [file, setFile] = useState<File | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const fileInput = useRef<HTMLInputElement>(null);
  const tradesId = useId();
  const confirmId = useId();

  function reset() {
    setStep(1);
    setError(null);
    setNotFound(false);
    setCompanyName("");
    setRcNumber("");
    setContactName("");
    setContactEmail("");
    setContactPhone("");
    setContactRole("");
    setTrades("");
    setTerms("30 days");
    setFile(null);
    setConfirmed(false);
  }

  function close() {
    reset();
    onClose();
  }

  const normalize = (v: string) => v.toLowerCase().replace(/[^a-z0-9]/g, "");
  const alreadyAdded = (name: string) => existing.some((p) => p.name === name);

  function edit<T>(setter: (v: T) => void) {
    return (v: T) => {
      setter(v);
      setError(null);
      setNotFound(false);
    };
  }

  /** Step 1: look the company up on the platform. */
  function handleCheck(e?: FormEvent) {
    e?.preventDefault();
    if (notFound) {
      setError(null);
      setStep(2);
      return;
    }
    if (!companyName.trim() || !rcNumber.trim()) {
      setError("Enter the company name and CAC registration number");
      return;
    }
    const match = PRINCIPAL_DIRECTORY.find(
      (p) =>
        normalize(p.name) === normalize(companyName) ||
        (p.rcNumber && normalize(p.rcNumber) === normalize(rcNumber)),
    );
    if (!match) {
      setNotFound(true);
      setError("Principal not found");
      return;
    }
    if (alreadyAdded(match.name)) {
      setError(`${match.name} is already on your principals`);
      return;
    }
    vendorPortalActions.addPrincipal({ ...match, status: "approved" });
    toast.success("Principal added successfully");
    close();
  }

  function handleContact(e: FormEvent) {
    e.preventDefault();
    if (!contactName.trim()) {
      setError("Enter the contact person's full name");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(contactEmail.trim())) {
      setError("Enter a valid work email");
      return;
    }
    setError(null);
    setStep(3);
  }

  function handleHistory(e: FormEvent) {
    e.preventDefault();
    const count = Number(trades);
    if (trades.trim() === "" || !Number.isFinite(count) || count < 0) {
      setError("Enter how many successful transactions you have had with them");
      return;
    }
    if (count < 3) {
      setError("Principals need at least 3 successful transactions with you");
      return;
    }
    setError(null);
    setStep(4);
  }

  function handleSend(e: FormEvent) {
    e.preventDefault();
    if (!confirmed) {
      setError("Please confirm the details before sending");
      return;
    }
    vendorPortalActions.addPrincipal({
      name: companyName.trim(),
      rcNumber: rcNumber.trim() || undefined,
      email: contactEmail.trim(),
      tradesCount: Number(trades),
      usualPaymentTerms: terms,
      note: [contactName.trim(), contactRole.trim()].filter(Boolean).join(" · "),
      status: "invited",
      inviteSentAt: new Date().toISOString(),
    });
    toast.success("Principal added successfully");
    close();
  }

  const onSubmit = step === 1 ? handleCheck : step === 2 ? handleContact : step === 3 ? handleHistory : handleSend;
  const primaryLabel =
    step === 1 ? (notFound ? "Add new principal" : "Check platform") : step === 4 ? "Send invitation" : "Continue";

  const description = DESCRIPTIONS[step];

  return (
    <Modal
      open={open}
      onClose={close}
      persistent
      hideClose
      variant="dialog"
      width={656}
      bodyClassName="sm:pb-[42px]"
      title={<span className="block text-[28px] leading-10 font-semibold tracking-[-0.02em]">{TITLES[step]}</span>}
    >
      <form onSubmit={onSubmit} noValidate>
        <SliderProgressBar variant="pill" percent={step * 25} className="h-[6.5px]" />

        {description && (
          <p className={cn("font-jakarta mt-[10px] text-[16.17px] leading-[23px] text-[#727272] dark:text-slate-400", step === 1 ? "max-w-[480px]" : "-mr-3")}>
            {description}
          </p>
        )}

        <div className="mt-[23px] flex flex-col gap-[11.5px]">
          {step === 1 && (
            <>
              <TextField
                label="Company name"
                value={companyName}
                onChange={edit(setCompanyName)}
                placeholder="Enter company name"
                autoFocus
              />
              <TextField
                label="CAC registration number"
                value={rcNumber}
                onChange={edit(setRcNumber)}
                placeholder="e.g. RC v123456"
              />
            </>
          )}

          {step === 2 && (
            <>
              <TextField label="Full name" value={contactName} onChange={edit(setContactName)} placeholder="Enter contact person name" autoFocus />
              <TextField label="Work email" type="email" value={contactEmail} onChange={edit(setContactEmail)} placeholder="name@company.com" />
              <TextField label="Phone" type="tel" value={contactPhone} onChange={edit(setContactPhone)} placeholder="09100000000" />
              <TextField label="Role at the company" value={contactRole} onChange={edit(setContactRole)} placeholder="e.g. Head of procurement" />
            </>
          )}

          {step === 3 && (
            <>
              <Field label="Successful transactions with them" htmlFor={tradesId}>
                <div className="relative">
                  <input
                    id={tradesId}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={trades}
                    onChange={(e) => edit(setTrades)(e.target.value)}
                    placeholder="0"
                    className={cn(INPUT, "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none")}
                  />
                  <div className="absolute inset-y-0 right-[22px] flex flex-col">
                    <button
                      type="button"
                      aria-label="Increase"
                      onClick={() => edit(setTrades)(String((Number(trades) || 0) + 1))}
                      className="h-1/2 w-5 cursor-pointer"
                    />
                    <button
                      type="button"
                      aria-label="Decrease"
                      onClick={() => edit(setTrades)(String(Math.max(0, (Number(trades) || 0) - 1)))}
                      className="h-1/2 w-5 cursor-pointer"
                    />
                  </div>
                  <span aria-hidden className="pointer-events-none absolute top-1/2 right-[22px] -translate-y-1/2">
                    <SpinGlyph />
                  </span>
                </div>
              </Field>

              <TermsSelect value={terms} onChange={setTerms} />

              <Field label="Proof of past trades (invoices, POs or payment records)">
                <div className="flex h-[73px] items-center gap-[21px] rounded-[10px] border border-dashed border-[#2F3548] px-[22px]">
                  <input
                    ref={fileInput}
                    type="file"
                    className="sr-only"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                    tabIndex={-1}
                  />
                  <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    className="h-[27px] w-[129px] cursor-pointer rounded-[4px] border border-[#D5D8DE] bg-white text-[15.5px] text-[#0B1526] shadow-[0_1px_2px_rgba(0,0,0,0.08)] hover:bg-[#F7F8FA]"
                  >
                    Choose File
                  </button>
                  <span className="min-w-0 truncate text-[15px] text-[#0B1526] dark:text-slate-200">
                    {file ? file.name : "No file selected"}
                  </span>
                </div>
              </Field>
            </>
          )}

          {step === 4 && (
            <>
              <div className="grid grid-cols-[313px_minmax(0,1fr)] gap-y-[32px]">
                <SummaryItem label="Company" value={companyName.trim()} />
                <SummaryItem label="CAC" value={rcNumber.trim()} />
                <SummaryItem label="Contact" value={contactPhone.trim() || contactName.trim()} />
                <SummaryItem label="Email" value={contactEmail.trim()} />
                <SummaryItem label="Transactions" value={trades.trim()} />
                <SummaryItem label="Terms" value={terms} />
              </div>

              <label
                htmlFor={confirmId}
                className="mt-[2px] flex cursor-pointer items-start gap-[14px] text-[12.4px] leading-4 text-[#2B2F36] dark:text-slate-300"
              >
                <input
                  id={confirmId}
                  type="checkbox"
                  checked={confirmed}
                  onChange={(e) => {
                    setConfirmed(e.target.checked);
                    setError(null);
                  }}
                  className="mt-[2px] size-4 shrink-0 cursor-pointer accent-[#0E213F]"
                />
                <span>
                  I confirm these details are accurate and this person has agreed to be contacted by V-1 IDF.
                </span>
              </label>
            </>
          )}
        </div>

        {error && (
          <p
            role="alert"
            className="mt-[7px] flex min-h-[35px] w-[calc(100%-6px)] items-center rounded-[7px] bg-[#FCD5D2] px-[10px] text-[12.1px] leading-4 font-bold text-[#C41E1E]"
          >
            {error}
          </p>
        )}

        <div className={cn("flex justify-end gap-[22px]", step === 3 ? "mt-[32px]" : step === 2 ? "mt-[18px]" : "mt-[28px]")}>
          <button
            type="button"
            onClick={close}
            className={cn(
              BTN_BASE,
              "border border-[#0E213F] bg-white text-[#0E213F] shadow-[0_0_22px_rgba(120,190,255,0.4)] hover:bg-[#F4F8FD] dark:bg-slate-800 dark:text-white",
            )}
          >
            Cancel
          </button>
          <button
            type="submit"
            className={cn(BTN_BASE, "bg-[#0E213F] text-white shadow-[0_0_22px_rgba(120,190,255,0.4)] hover:bg-[#16305C]")}
          >
            {primaryLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}
