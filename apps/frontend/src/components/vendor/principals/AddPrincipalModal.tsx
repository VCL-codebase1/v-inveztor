"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Modal } from "@/components/portal/ui/Modal";
import {
  GradientInput,
  OutlineButton,
  PrimaryButton,
  gradientBoxClass,
  portalInputClass,
} from "@/components/portal/ui/fields";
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

type Step = "search" | "invite";

export function AddPrincipalModal({ open, existing, onClose }: AddPrincipalModalProps) {
  const [step, setStep] = useState<Step>("search");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [companyName, setCompanyName] = useState("");
  const [rcNumber, setRcNumber] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PRINCIPAL_DIRECTORY.filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.rcNumber ?? "").toLowerCase().includes(q),
    );
  }, [query]);

  const alreadyAdded = (name: string) => existing.some((p) => p.name === name);

  function reset() {
    setStep("search");
    setQuery("");
    setSelectedId(null);
    setCompanyName("");
    setRcNumber("");
    setContactName("");
    setContactEmail("");
    setContactPhone("");
  }

  function close() {
    reset();
    onClose();
  }

  function handleLink(e: FormEvent) {
    e.preventDefault();
    const principal = PRINCIPAL_DIRECTORY.find((p) => p.id === selectedId);
    if (!principal) {
      toast.info(
        "Please select a principal from the list, or invite them if they are not listed.",
      );
      return;
    }
    vendorPortalActions.addPrincipal({ ...principal, status: "approved" });
    toast.success(`${principal.name} added to your principals`);
    close();
  }

  function handleInvite(e: FormEvent) {
    e.preventDefault();
    if (!companyName.trim() || !contactName.trim() || !/^\S+@\S+\.\S+$/.test(contactEmail)) {
      toast.error("Add the company name, a contact name and a valid email");
      return;
    }
    vendorPortalActions.addPrincipal({
      name: companyName.trim(),
      rcNumber: rcNumber.trim() || undefined,
      email: contactEmail.trim(),
      status: "invited",
      inviteSentAt: new Date().toISOString(),
    });
    toast.success(`Invitation sent to ${contactEmail.trim()}`);
    close();
  }

  return (
    <Modal
      open={open}
      onClose={close}
      persistent
      width={step === "invite" ? 540 : 520}
      title={
        <span className="font-jakarta text-lg font-bold tracking-wide sm:text-xl">
          {step === "search" ? "Add a principal" : "Invite a principal"}
        </span>
      }
    >
      {step === "search" ? (
        <form onSubmit={handleLink} className="space-y-4">
          <p className="text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
            Search by company name or CAC number. We check whether they are
            already on the platform.
          </p>

          <div className={gradientBoxClass}>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search company name or RC number"
              aria-label="Search principals"
              className={portalInputClass}
            />
          </div>

          <ul className="custom-scrollbar max-h-64 space-y-1.5 overflow-y-auto pr-1">
            {results.map((p) => {
              const added = alreadyAdded(p.name);
              const active = selectedId === p.id;
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    disabled={added}
                    onClick={() => setSelectedId(p.id)}
                    className={cn(
                      "flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                      active
                        ? "border-[#0D2242] bg-[#EEF2F9] dark:border-[#4DB69D] dark:bg-[#0D2242]/40"
                        : "border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800",
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-bold text-[#0B1526] dark:text-white">
                        {p.name}
                      </span>
                      <span className="block truncate text-[11px] text-[#64748B] dark:text-slate-400">
                        {p.rcNumber} · {p.sector}
                      </span>
                    </span>
                    <span className="shrink-0 text-[11px] font-semibold text-[#0D2242] dark:text-[#4DB69D]">
                      {added ? "Already added" : "On platform"}
                    </span>
                  </button>
                </li>
              );
            })}
            {results.length === 0 && (
              <li className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-xs text-[#64748B] dark:border-slate-700 dark:text-slate-400">
                No match for &ldquo;{query}&rdquo;. You can invite them instead.
              </li>
            )}
          </ul>

          <div className="flex flex-col-reverse items-stretch gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                setCompanyName(query.trim());
                setStep("invite");
              }}
              className="cursor-pointer text-left text-xs font-semibold text-[#0D2242] hover:underline dark:text-[#4DB69D]"
            >
              Not listed? Invite principal
            </button>
            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              <OutlineButton type="button" onClick={close}>
                Cancel
              </OutlineButton>
              <PrimaryButton type="submit">Add principal</PrimaryButton>
            </div>
          </div>
        </form>
      ) : (
        <form onSubmit={handleInvite} className="space-y-3.5">
          <p className="text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
            We email your contact a secure link to verify the trade history you
            declare. Principals must be established buyers you have traded with
            at least 3 times.
          </p>
          <GradientInput label="Company name" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="e.g. Kano Mills Plc" />
          <GradientInput label="CAC / RC number (optional)" value={rcNumber} onChange={(e) => setRcNumber(e.target.value)} placeholder="RC 0000000" />
          <GradientInput label="Contact full name" value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Accounts payable contact" />
          <div className="grid gap-3.5 sm:grid-cols-2">
            <GradientInput label="Contact email" type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="name@company.com" />
            <GradientInput label="Contact phone" type="tel" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="+234 000 000 0000" />
          </div>

          <div className="flex flex-col-reverse items-stretch justify-end gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center dark:border-slate-800">
            <OutlineButton type="button" onClick={() => setStep("search")}>
              Back
            </OutlineButton>
            <PrimaryButton type="submit">Send invitation</PrimaryButton>
          </div>
        </form>
      )}
    </Modal>
  );
}
