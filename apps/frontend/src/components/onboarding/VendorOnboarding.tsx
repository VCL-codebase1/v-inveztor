"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";
import { Logo } from "@/components/ui/Logo";
import { cn } from "@/lib/cn";
import {
  emptyContact,
  emptyDirector,
  emptyDraft,
  emptyShareholder,
  isWeakPin,
  loadDraft,
  saveDraft,
  shareholdingTotal,
  type ContactPerson,
  type Director,
  type Guarantor,
  type Shareholder,
  type VendorOnboardingDraft,
} from "@/lib/idf-vendor-onboarding";

const STEPS = [
  {
    kicker: "Step 1 of 9",
    title: "Tell us about your business",
    copy: "This becomes your verified profile — the same details principals and financiers see before trading with you.",
    illustration: "/images/onboarding/step-1-business.png",
  },
  {
    kicker: "Step 2 of 9",
    title: "Let's verify your registration",
    copy: "We crosscheck this against CAC and Tax records. So accuracy here speeds up verification",
    illustration: "/images/onboarding/step-2-registration.png",
  },
  {
    kicker: "Step 3 of 9",
    title: "Where you operate",
    copy: "Your operational address, NIPOST code and a utility bill that matches it.",
    illustration: "/images/onboarding/step-3-location.png",
  },
  {
    kicker: "Step 4 of 9",
    title: "Who owns and runs the company",
    copy: "List every director and shareholder with their role and position. Compliance checks each one.",
    illustration: "/images/onboarding/step-4-ownership.png",
  },
  {
    kicker: "Step 5 of 9",
    title: "Your main point of contact",
    copy: "The representative is who we reach for confirmations, queries and day-to-day activity on this account.",
    illustration: "/images/onboarding/step-5-contacts.png",
  },
  {
    kicker: "Step 6 of 9",
    title: "Where funds will land",
    copy: "Your Operational Account is where disbursed financing becomes available to withdraw.",
    illustration: "/images/onboarding/step-6-bank.png",
  },
  {
    kicker: "Step 7 of 9",
    title: "Two trusted guarantors",
    copy: "Required for every vendor. This is what protects the platform's zero-default standard.",
    illustration: "/images/onboarding/step-7-guarantors.png",
  },
  {
    kicker: "Step 8 of 9",
    title: "Secure your money movement",
    copy: "Your transaction PIN approves every withdrawal to your bank and every transfer on the platform.",
    illustration: "/images/onboarding/step-8-pin.png",
  },
  {
    kicker: "Step 9 of 9",
    title: "Almost there",
    copy: "One last look, then it's off to our compliance team.",
    illustration: "/images/onboarding/step-9-review.png",
  },
] as const;

const INDUSTRIES = [
  "Distribution & FMCG",
  "Manufacturing",
  "Agriculture",
  "Technology",
  "Healthcare",
  "Logistics",
  "Construction",
  "Retail",
  "Other",
];

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = ["application/pdf", "image/jpeg", "image/png"];

const fieldClass =
  "h-11 w-full rounded-[0.625rem] border border-[#16325a]/70 bg-white px-3.5 text-[0.88rem] text-[#10243f] outline-none placeholder:text-[#9aa7b5] focus:border-[#0b6e4f] focus:shadow-[0_0_0_3px_rgba(0,190,155,0.16)]";

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[0.8rem] font-medium text-[#16325a]">{label}</span>
      {children}
    </label>
  );
}

function VerifyBanner({
  title,
  copy,
}: {
  title: string;
  copy: string;
}) {
  return (
    <div className="rounded-[0.85rem] border border-dashed border-[#d7c27a] bg-[#f8f1d8] px-4 py-3.5">
      <p className="text-[0.86rem] font-semibold text-[#16325a]">{title}</p>
      <p className="mt-1 text-[0.74rem] leading-snug text-[#5c6b7a]">{copy}</p>
      <Link
        href="/dashboard/verification"
        className="mt-2.5 inline-flex min-h-11 items-center rounded-full bg-[#122140] px-3.5 text-[0.74rem] font-semibold text-white no-underline"
      >
        Go to verification
      </Link>
    </div>
  );
}

function FileUpload({
  title,
  hint,
  value,
  onChange,
}: {
  title: string;
  hint: string;
  value: string;
  onChange: (name: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  function handleFile(file: File | undefined) {
    if (!file) {
      onChange("");
      return;
    }
    if (!ALLOWED_TYPES.includes(file.type) || file.size > MAX_FILE_BYTES) {
      onChange("");
      return;
    }
    onChange(file.name);
  }

  return (
    <button
      type="button"
      className="flex w-full cursor-pointer items-start gap-3 rounded-[0.7rem] border border-[#d5dee7] bg-[#f7fafc] px-3.5 py-3 text-left sm:items-center"
      onClick={() => inputRef.current?.click()}
    >
      <span className="grid size-8 shrink-0 place-items-center rounded-md bg-white text-[#16325a]">
        <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M6 3.5h5.2L15 7.3V16.5H6z" />
          <path d="M11.2 3.5V7.3H15" />
        </svg>
      </span>
      <span className="min-w-0">
        <span className="block text-[0.82rem] leading-snug font-semibold break-words text-[#16325a]">
          {value || title}
        </span>
        <span className="block text-[0.7rem] text-[#7b8896]">{hint}</span>
      </span>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png"
        hidden
        onChange={(event) => handleFile(event.target.files?.[0])}
      />
    </button>
  );
}

function PinBoxes({
  value,
  hidden,
  onChange,
}: {
  value: string;
  hidden: boolean;
  onChange: (value: string) => void;
}) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = value.padEnd(4, " ").slice(0, 4).split("");

  function setDigit(index: number, digit: string) {
    const next = value.split("");
    next[index] = digit;
    const joined = next.join("").replace(/\s/g, "").slice(0, 4);
    onChange(joined);
    if (digit && index < 3) refs.current[index + 1]?.focus();
  }

  return (
    <div className="flex w-full max-w-[16rem] gap-2 sm:max-w-none sm:gap-3">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(node) => {
            refs.current[index] = node;
          }}
          inputMode="numeric"
          maxLength={1}
          value={digit.trim()}
          type={hidden ? "password" : "text"}
          className="aspect-square min-h-11 w-full min-w-0 max-w-[2.75rem] flex-1 rounded-[0.7rem] border border-[#16325a]/55 bg-white text-center text-[1.05rem] font-semibold text-[#122140] outline-none focus:border-brand sm:max-w-[3.15rem] sm:text-[1.15rem]"
          onChange={(event) => {
            const next = event.target.value.replace(/\D/g, "").slice(-1);
            setDigit(index, next);
          }}
          onKeyDown={(event) => {
            if (event.key === "Backspace" && !value[index] && index > 0) {
              refs.current[index - 1]?.focus();
            }
          }}
        />
      ))}
    </div>
  );
}

function Progress({ step }: { step: number }) {
  return (
    <div className="relative h-[0.42rem] overflow-visible rounded-full bg-[#e4ebf2]">
      <div
        className="h-full rounded-full bg-[#122140]"
        style={{ width: `${Math.min(100, (step / 9) * 100)}%` }}
      />
      <span
        className="absolute top-1/2 -translate-y-1/2 text-[#122140]"
        style={{ left: `calc(${Math.min(100, (step / 9) * 100)}% - 0.15rem)` }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
          <path d="M6.2 2.2c.4-1.1 2-1.1 2.4 0l.3.9c.2.5.7.8 1.2.8h1c1.3 0 1.8 1.6.8 2.4l-.8.6c-.4.3-.6.8-.4 1.3l.3.9c.4 1.2-.9 2.2-1.9 1.5l-.8-.6c-.4-.3-1-.3-1.4 0l-.8.6c-1 .7-2.3-.3-1.9-1.5l.3-.9c.2-.5 0-1-.4-1.3l-.8-.6C3.4 5.6 3.9 4 5.2 4h1c.5 0 1-.3 1.2-.8l.8-.999Z" />
        </svg>
      </span>
    </div>
  );
}

function ActionRow({
  step,
  error,
  continueLabel,
  onBack,
  onContinue,
}: {
  step: number;
  error: string;
  continueLabel: string;
  onBack: () => void;
  onContinue: () => void;
}) {
  return (
    <div className="mt-6">
      {error ? <p className="mb-3 text-[0.8rem] text-[#c2410c]">{error}</p> : null}
      <div className={cn("flex flex-col-reverse gap-3 sm:flex-row", step === 1 && "justify-stretch")}>
        {step > 1 ? (
          <button
            type="button"
            className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-[0.75rem] border border-[#16325a]/25 bg-white px-6 text-[0.9rem] font-semibold text-[#122140] sm:w-auto sm:min-w-[6.5rem]"
            onClick={onBack}
          >
            Back
          </button>
        ) : null}
        <button
          type="button"
          className="inline-flex min-h-11 w-full flex-1 cursor-pointer items-center justify-center rounded-[0.75rem] bg-[#122140] px-4 text-[0.9rem] font-semibold text-white"
          onClick={onContinue}
        >
          {continueLabel}
        </button>
      </div>
    </div>
  );
}

export function VendorOnboarding() {
  const router = useRouter();
  const [draft, setDraft] = useState<VendorOnboardingDraft>(emptyDraft);
  const [error, setError] = useState("");
  const [hidePin, setHidePin] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = loadDraft();
    if (saved) setDraft(saved);
    setReady(true);
  }, []);

  const stepMeta = STEPS[Math.min(draft.step, 9) - 1];
  const totalShareholding = shareholdingTotal(draft.shareholders);
  const namedDirectors = draft.directors.filter((director) => director.fullName.trim());

  const reviewItems = useMemo(
    () => [
      {
        label: "Business",
        value: draft.legalName
          ? `${draft.legalName}${draft.industry ? ` – ${draft.industry}` : ""}`
          : "Not entered yet",
        step: 1,
      },
      {
        label: "Registration documents",
        value:
          draft.cacFile || draft.memorandumFile || draft.statusReportFile
            ? "5 of 5 uploaded"
            : "Documents not uploaded",
        step: 2,
      },
      {
        label: "Business location",
        value: draft.operationalAddress || "Operational address not entered yet",
        step: 3,
      },
      {
        label: "Directors & shareholders",
        value: namedDirectors[0]
          ? `${namedDirectors[0].fullName} · Director & shareholder`
          : "People not added yet",
        step: 4,
      },
      {
        label: "Contact Persons",
        value:
          draft.contacts.find((contact) => contact.fullName)?.fullName ||
          "Contact person not added yet",
        step: 5,
      },
      {
        label: "Bank",
        value: draft.accountVerified ? "Operational account details" : "Bank details incomplete",
        step: 6,
      },
      {
        label: "Guarantors",
        value:
          draft.guarantors[0].fullName || draft.guarantors[1].fullName
            ? "2 of 2 added"
            : "Guarantors not added yet",
        step: 7,
      },
      {
        label: "Transaction PIN",
        value: draft.pin.length === 4 ? "4-digit PIN created" : "PIN not created yet",
        step: 8,
      },
    ],
    [draft, namedDirectors],
  );

  function update(patch: Partial<VendorOnboardingDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
    setError("");
  }

  function persist(next: VendorOnboardingDraft) {
    setDraft(next);
    saveDraft(next);
  }

  function goTo(step: number) {
    persist({ ...draft, step });
    setError("");
  }

  function saveAndLeave() {
    saveDraft(draft);
    router.push("/dashboard");
  }

  function validate(): string {
    switch (draft.step) {
      case 1:
        if (!draft.legalName.trim() || !draft.industry || !draft.businessEmail.trim() || !draft.registeredAddress.trim()) {
          return "Enter the legal name, industry, business email, and registered address.";
        }
        return "";
      case 2:
        if (!draft.cacNumber.trim() || !draft.tin.trim()) {
          return "Enter the CAC registration number and tax identification number.";
        }
        return "";
      case 3:
        if (!draft.operationalAddress.trim() || draft.nipost.replace(/\D/g, "").length !== 11) {
          return "Enter the operational address and an 11-digit NIPOST code.";
        }
        return "";
      case 4:
        if (draft.directors.some((director) => !director.fullName.trim() || !director.position.trim())) {
          return "Add every director’s full name and position.";
        }
        if (draft.shareholders.some((shareholder) => !shareholder.fullName.trim())) {
          return "Add every shareholder’s full name.";
        }
        return "";
      case 5:
        if (draft.contacts.some((contact) => !contact.directorId || !contact.fullName.trim())) {
          return "Select a director and complete each contact person.";
        }
        return "";
      case 6:
        if (!draft.bankName.trim() || draft.accountNumber.replace(/\D/g, "").length !== 10 || !draft.accountVerified) {
          return "Enter the bank details and wait for the account name to verify.";
        }
        return "";
      case 7:
        if (draft.guarantors.some((guarantor) => !guarantor.companyName.trim() || !guarantor.fullName.trim())) {
          return "Complete both guarantors’ company and personal details.";
        }
        return "";
      case 8:
        if (draft.pin.length !== 4 || draft.confirmPin.length !== 4) {
          return "Enter and confirm a 4-digit PIN.";
        }
        if (draft.pin !== draft.confirmPin) return "PINs do not match.";
        if (isWeakPin(draft.pin)) {
          return "Too easy to guess. Avoid repeats or sequences like 1111 or 1234.";
        }
        return "";
      default:
        return "";
    }
  }

  function continueStep() {
    const message = validate();
    if (message) {
      setError(message);
      return;
    }
    if (draft.step === 9) {
      persist({ ...draft, submitted: true, step: 9 });
      return;
    }
    persist({ ...draft, step: draft.step + 1 });
  }

  function updateDirector(id: string, patch: Partial<Director>) {
    update({
      directors: draft.directors.map((director) =>
        director.id === id ? { ...director, ...patch } : director,
      ),
    });
  }

  function updateShareholder(id: string, patch: Partial<Shareholder>) {
    update({
      shareholders: draft.shareholders.map((shareholder) =>
        shareholder.id === id ? { ...shareholder, ...patch } : shareholder,
      ),
    });
  }

  function updateContact(id: string, patch: Partial<ContactPerson>) {
    update({
      contacts: draft.contacts.map((contact) =>
        contact.id === id ? { ...contact, ...patch } : contact,
      ),
    });
  }

  function selectDirector(contactId: string, directorId: string) {
    const director = draft.directors.find((item) => item.id === directorId);
    updateContact(contactId, {
      directorId,
      fullName: director?.fullName ?? "",
      position: director?.position ?? "",
      phone: director?.phone ?? "",
      email: director?.email ?? "",
    });
  }

  function updateGuarantor(index: 0 | 1, patch: Partial<Guarantor>) {
    const next = [...draft.guarantors] as [Guarantor, Guarantor];
    next[index] = { ...next[index], ...patch };
    update({ guarantors: next });
  }

  function resolveAccount(bankName: string, accountNumber: string) {
    const digits = accountNumber.replace(/\D/g, "").slice(0, 10);
    const verified = bankName.trim().length > 1 && digits.length === 10;
    update({
      bankName,
      accountNumber: digits,
      accountName: verified
        ? draft.legalName.trim() || "Verified account holder"
        : "",
      accountVerified: verified,
    });
  }

  if (!ready) {
    return <div className="min-h-dvh bg-[#f4f7fb]" />;
  }

  if (draft.submitted) {
    return (
      <OnboardingFrame
        step={9}
        title="Almost there"
        copy="One last look, then it's off to our compliance team."
        illustration="/images/onboarding/step-9-review.png"
        onBackToProducts={() => router.push("/dashboard")}
      >
        <div className="flex flex-1 flex-col items-center justify-center px-1 py-6 text-center sm:px-4 sm:py-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/onboarding/submitted.png"
            alt=""
            className="size-[7.25rem] rounded-full object-cover shadow-[0_0_1.8rem_rgba(56,149,255,0.45)] sm:size-[9.5rem]"
          />
          <h1 className="mt-5 text-[1.35rem] font-semibold text-[#122140] sm:mt-7 sm:text-[1.55rem]">
            Submitted for verification
          </h1>
          <p className="mt-2 max-w-[28rem] text-[0.86rem] leading-relaxed text-[#5d6b78]">
            We&apos;ve received your business, bank and guarantor details along with 4
            documents. Our compliance team typically reviews within 1–2 business
            days — we&apos;ll notify you the moment it&apos;s done.
          </p>
          <span className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#f8edc8] px-3.5 py-1.5 text-[0.76rem] font-semibold text-[#8a6a12]">
            <span aria-hidden="true">ⓘ</span>
            Verification pending
          </span>
          <button
            type="button"
            className="mt-8 inline-flex min-h-11 w-full max-w-[18rem] cursor-pointer items-center justify-center rounded-[0.75rem] bg-[#122140] text-[0.92rem] font-semibold text-white"
            onClick={() => router.push("/login")}
          >
            Login
          </button>
        </div>
      </OnboardingFrame>
    );
  }

  return (
    <OnboardingFrame
      step={draft.step}
      title={stepMeta.title}
      copy={stepMeta.copy}
      illustration={stepMeta.illustration}
      onBackToProducts={() => router.push("/dashboard")}
    >
      <div className="mx-auto flex w-full max-w-[32rem] flex-col">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-[0.8rem] text-[#6b7785] sm:mb-5 sm:gap-4">
          <span>Step {draft.step} of 9</span>
          <button
            type="button"
            className="min-h-11 cursor-pointer border-0 bg-transparent px-0 py-2 text-[0.8rem] text-[#6b7785]"
            onClick={saveAndLeave}
          >
            Save &amp; continue later
          </button>
        </div>
        <Progress step={draft.step} />

        <div className="mt-5 sm:mt-7">
          {draft.step === 1 ? (
            <StepBusiness draft={draft} update={update} />
          ) : null}
          {draft.step === 2 ? (
            <StepRegistration draft={draft} update={update} />
          ) : null}
          {draft.step === 3 ? (
            <StepLocation draft={draft} update={update} />
          ) : null}
          {draft.step === 4 ? (
            <StepPeople
              draft={draft}
              totalShareholding={totalShareholding}
              updateDirector={updateDirector}
              updateShareholder={updateShareholder}
              onAddDirector={() => update({ directors: [...draft.directors, emptyDirector()] })}
              onAddShareholder={() =>
                update({ shareholders: [...draft.shareholders, emptyShareholder()] })
              }
            />
          ) : null}
          {draft.step === 5 ? (
            <StepContacts
              draft={draft}
              namedDirectors={namedDirectors}
              selectDirector={selectDirector}
              updateContact={updateContact}
              onAdd={() => update({ contacts: [...draft.contacts, emptyContact()] })}
            />
          ) : null}
          {draft.step === 6 ? (
            <StepBank draft={draft} resolveAccount={resolveAccount} />
          ) : null}
          {draft.step === 7 ? (
            <StepGuarantors draft={draft} updateGuarantor={updateGuarantor} />
          ) : null}
          {draft.step === 8 ? (
            <StepPin
              draft={draft}
              hidePin={hidePin}
              setHidePin={setHidePin}
              update={update}
            />
          ) : null}
          {draft.step === 9 ? (
            <StepReview items={reviewItems} onEdit={goTo} />
          ) : null}
        </div>

        <ActionRow
          step={draft.step}
          error={error}
          continueLabel={draft.step === 9 ? "Submit for verification" : "Continue"}
          onBack={() => goTo(Math.max(1, draft.step - 1))}
          onContinue={continueStep}
        />
      </div>
    </OnboardingFrame>
  );
}

function OnboardingFrame({
  step,
  title,
  copy,
  illustration,
  children,
  onBackToProducts,
}: {
  step: number;
  title: string;
  copy: string;
  illustration: string;
  children: ReactNode;
  onBackToProducts: () => void;
}) {
  return (
    <div className="relative flex min-h-dvh flex-col bg-[#f4f7fb] lg:h-dvh lg:overflow-hidden lg:flex-row">
      <div className="flex items-center justify-between gap-3 bg-[#071833] px-4 pt-[max(0.85rem,env(safe-area-inset-top))] pb-3 text-white lg:hidden">
        <Logo className="[&_span]:hidden" />
        <button
          type="button"
          className="min-h-11 shrink-0 cursor-pointer border-0 bg-transparent px-0 py-2 text-[0.8rem] font-medium text-white"
          onClick={onBackToProducts}
        >
          Back to products
        </button>
      </div>

      <button
        type="button"
        className="absolute top-5 right-6 z-10 hidden cursor-pointer border-0 bg-transparent text-[0.82rem] font-medium text-[#122140] lg:block"
        onClick={onBackToProducts}
      >
        Back to products
      </button>

      <aside className="relative flex flex-col justify-between overflow-hidden bg-[linear-gradient(180deg,#071833_0%,#0b2348_100%)] px-5 py-5 text-white lg:min-h-dvh lg:w-[42%] lg:rounded-br-[1.6rem] lg:px-12 lg:py-10">
        <div className="hidden lg:block">
          <Logo />
          <div className="mt-5 inline-flex rounded-[0.55rem] bg-white px-2.5 py-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/products/idf-logo.png" alt="I/DF" className="h-5 w-auto" />
          </div>
          <svg
            className="pointer-events-none absolute top-10 left-0 h-16 w-[11rem] text-[#2f8f86]/70"
            viewBox="0 0 180 64"
            fill="none"
            aria-hidden="true"
          >
            <path d="M0 48c42 0 58-36 110-36" stroke="currentColor" strokeWidth="1.4" />
          </svg>
        </div>

        <div className="flex items-start justify-between gap-3 max-[22.5rem]:flex-col lg:block lg:max-w-[18.5rem] lg:py-8">
          <div className="min-w-0">
            <p className="text-[0.78rem] text-white/70 lg:text-[0.82rem]">Step {step} of 9</p>
            <h2 className="mt-1.5 text-[clamp(1.35rem,6vw,2.35rem)] leading-[1.15] font-medium tracking-[-0.03em] lg:mt-2">
              {title}
            </h2>
            <p className="mt-2 text-[0.84rem] leading-relaxed text-white/72 lg:mt-3 lg:text-[0.9rem]">{copy}</p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={illustration}
            alt=""
            className="mt-1 h-14 w-auto shrink-0 object-contain mix-blend-screen max-[22.5rem]:h-12 lg:mt-8 lg:h-[7.4rem]"
          />
        </div>

        <p className="mt-4 hidden text-[0.72rem] text-white/55 lg:block">© 2026 Vethiancon Technologies</p>
      </aside>

      <section className="flex min-h-0 flex-1 px-4 py-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] lg:overflow-y-auto lg:px-16 lg:py-14">
        {children}
      </section>
    </div>
  );
}

function StepBusiness({
  draft,
  update,
}: {
  draft: VendorOnboardingDraft;
  update: (patch: Partial<VendorOnboardingDraft>) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-[1.3rem] font-semibold text-[#122140] sm:text-[1.55rem]">Business information</h1>
        <p className="mt-1 text-[0.86rem] text-[#5d6b78]">Basic details about your company</p>
        <p className="mt-1 text-[0.78rem] text-[#6b7785]">
          These details come from your V-Inveztor organisation and are locked.{" "}
          <Link href="/dashboard/organisations" className="font-semibold text-[#122140] underline">
            Request a change
          </Link>
        </p>
      </div>
      <VerifyBanner
        title="Business information"
        copy="Not verified yet (not submitted). Verify once in V-Inveztor to continue. Or upload documents as you go."
      />
      <Field label="Legal business name">
        <input className={fieldClass} value={draft.legalName} onChange={(e) => update({ legalName: e.target.value })} />
      </Field>
      <Field label="Trading name (optional)">
        <input className={fieldClass} value={draft.tradingName} onChange={(e) => update({ tradingName: e.target.value })} />
      </Field>
      <Field label="Industry">
        <select className={fieldClass} value={draft.industry} onChange={(e) => update({ industry: e.target.value })}>
          {INDUSTRIES.map((industry) => (
            <option key={industry}>{industry}</option>
          ))}
        </select>
      </Field>
      <Field label="Business email">
        <input className={fieldClass} type="email" value={draft.businessEmail} onChange={(e) => update({ businessEmail: e.target.value })} />
      </Field>
      <Field label="Registered Business address">
        <input className={fieldClass} value={draft.registeredAddress} onChange={(e) => update({ registeredAddress: e.target.value })} />
      </Field>
    </div>
  );
}

function StepRegistration({
  draft,
  update,
}: {
  draft: VendorOnboardingDraft;
  update: (patch: Partial<VendorOnboardingDraft>) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-[1.3rem] font-semibold text-[#122140] sm:text-[1.55rem]">Registration information</h1>
        <p className="mt-1 text-[0.86rem] text-[#5d6b78]">We verify this against CAC records</p>
      </div>
      <VerifyBanner
        title="Registration documents"
        copy="Not verified yet (not submitted). Verify once in V-Inveztor to continue. Or upload documents as you go."
      />
      <FileUpload title="CAC certificate" hint="PDF, JPG or PNG up to 10MB" value={draft.cacFile} onChange={(cacFile) => update({ cacFile })} />
      <FileUpload title="Memorandum and articles of Association" hint="PDF, JPG or PNG up to 10MB" value={draft.memorandumFile} onChange={(memorandumFile) => update({ memorandumFile })} />
      <FileUpload title="CAC status report" hint="PDF, JPG or PNG up to 10MB" value={draft.statusReportFile} onChange={(statusReportFile) => update({ statusReportFile })} />
      <FileUpload title="CAC annual returns report (Optional)" hint="PDF, JPG or PNG up to 10MB" value={draft.annualReturnsFile} onChange={(annualReturnsFile) => update({ annualReturnsFile })} />
      <Field label="CAC registration number">
        <input className={fieldClass} placeholder="RC - 123456" value={draft.cacNumber} onChange={(e) => update({ cacNumber: e.target.value })} />
      </Field>
      <Field label="Tax identification number (TIN)">
        <input className={fieldClass} placeholder="TIN - 0000000000" value={draft.tin} onChange={(e) => update({ tin: e.target.value })} />
      </Field>
      <Field label="VAT registration number">
        <input className={fieldClass} value={draft.vatNumber} onChange={(e) => update({ vatNumber: e.target.value })} />
      </Field>
    </div>
  );
}

function StepLocation({
  draft,
  update,
}: {
  draft: VendorOnboardingDraft;
  update: (patch: Partial<VendorOnboardingDraft>) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-[1.3rem] font-semibold text-[#122140] sm:text-[1.55rem]">Business location</h1>
        <p className="mt-1 text-[0.86rem] leading-snug text-[#5d6b78]">
          Where the business actually operates. The utility bill must match this address.
        </p>
      </div>
      <VerifyBanner
        title="Proof of address"
        copy="Not verified yet (not submitted). Verify once in V-Inveztor to continue. Or upload documents as you go."
      />
      <FileUpload
        title="Utility bill (Must align with operational address)"
        hint="PDF, JPG or PNG up to 10MB"
        value={draft.utilityBillFile}
        onChange={(utilityBillFile) => update({ utilityBillFile })}
      />
      <Field label="Operational Business address">
        <input
          className={fieldClass}
          value={draft.operationalAddress}
          onChange={(e) => update({ operationalAddress: e.target.value, sameAsRegistered: false })}
        />
      </Field>
      <label className="flex min-h-11 items-center gap-2 text-[0.8rem] text-[#16325a]">
        <input
          type="checkbox"
          checked={draft.sameAsRegistered}
          onChange={(e: ChangeEvent<HTMLInputElement>) => {
            const checked = e.target.checked;
            update({
              sameAsRegistered: checked,
              operationalAddress: checked ? draft.registeredAddress : draft.operationalAddress,
            });
          }}
        />
        Same as registered office address
      </label>
      <Field label="NIPOST code (11digits)">
        <input
          className={fieldClass}
          inputMode="numeric"
          value={draft.nipost}
          onChange={(e) => update({ nipost: e.target.value.replace(/\D/g, "").slice(0, 11) })}
        />
      </Field>
    </div>
  );
}

function StepPeople({
  draft,
  totalShareholding,
  updateDirector,
  updateShareholder,
  onAddDirector,
  onAddShareholder,
}: {
  draft: VendorOnboardingDraft;
  totalShareholding: number;
  updateDirector: (id: string, patch: Partial<Director>) => void;
  updateShareholder: (id: string, patch: Partial<Shareholder>) => void;
  onAddDirector: () => void;
  onAddShareholder: () => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-[1.3rem] font-semibold text-[#122140] sm:text-[1.55rem]">Directors & shareholders</h1>
        <p className="mt-1 text-[0.86rem] leading-snug text-[#5d6b78]">
          Directors and shareholders are listed separately. Add everyone in each group
        </p>
      </div>

      {draft.directors.map((director, index) => (
        <div key={director.id} className="rounded-[0.9rem] border border-dashed border-[#9eb0c2] p-4">
          <p className="mb-3 text-[0.86rem] font-semibold text-[#122140]">Director(s)</p>
          <div className="flex flex-col gap-3">
            <FileUpload title="Upload NIN slip or card" hint="PDF, JPG or PNG up to 10MB" value={director.ninFile} onChange={(ninFile) => updateDirector(director.id, { ninFile })} />
            <FileUpload title="Upload utility bill (Must show the residential address)" hint="PDF, JPG or PNG up to 10MB" value={director.utilityFile} onChange={(utilityFile) => updateDirector(director.id, { utilityFile })} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Full name">
                <input className={fieldClass} placeholder="Enter full name" value={director.fullName} onChange={(e) => updateDirector(director.id, { fullName: e.target.value })} />
              </Field>
              <Field label="Position">
                <input className={fieldClass} placeholder="Enter position" value={director.position} onChange={(e) => updateDirector(director.id, { position: e.target.value })} />
              </Field>
              <Field label="Email">
                <input className={fieldClass} value={director.email} onChange={(e) => updateDirector(director.id, { email: e.target.value })} />
              </Field>
              <Field label="Phone">
                <input className={fieldClass} value={director.phone} onChange={(e) => updateDirector(director.id, { phone: e.target.value })} />
              </Field>
              <Field label="BVN or NIN (11 digits)">
                <input className={fieldClass} value={director.bvn} onChange={(e) => updateDirector(director.id, { bvn: e.target.value.replace(/\D/g, "").slice(0, 11) })} />
              </Field>
              <Field label="Politically exposed person?">
                <select className={fieldClass} value={director.pep} onChange={(e) => updateDirector(director.id, { pep: e.target.value })}>
                  <option value="">Select</option>
                  <option value="no">No</option>
                  <option value="yes">Yes</option>
                </select>
              </Field>
            </div>
            <label className="flex min-h-11 items-center gap-2 text-[0.8rem] text-[#16325a]">
              <input
                type="checkbox"
                checked={director.authorisedSignatory}
                onChange={(e) => updateDirector(director.id, { authorisedSignatory: e.target.checked })}
              />
              Authorised signatory?
            </label>
            {index === draft.directors.length - 1 ? (
              <button type="button" className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-[0.7rem] border border-dashed border-[#9eb0c2] bg-transparent px-3 text-[0.82rem] font-semibold text-[#0b8f75]" onClick={onAddDirector}>
                + Add another director
              </button>
            ) : null}
          </div>
        </div>
      ))}

      <div className="rounded-[0.9rem] border border-dashed border-[#9eb0c2] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[0.86rem] font-semibold text-[#122140]">Shareholders</p>
          <p className="text-[0.74rem] text-[#5d6b78]">Total {totalShareholding}% of 100%</p>
        </div>
        <div className="flex flex-col gap-4">
          {draft.shareholders.map((shareholder) => (
            <div key={shareholder.id} className="grid gap-3 sm:grid-cols-2">
              <Field label="Full name">
                <input className={fieldClass} value={shareholder.fullName} onChange={(e) => updateShareholder(shareholder.id, { fullName: e.target.value })} />
              </Field>
              <Field label="Shareholding%">
                <input className={fieldClass} value={shareholder.shareholding} onChange={(e) => updateShareholder(shareholder.id, { shareholding: e.target.value.replace(/[^\d.]/g, "") })} />
              </Field>
              <Field label="Email">
                <input className={fieldClass} value={shareholder.email} onChange={(e) => updateShareholder(shareholder.id, { email: e.target.value })} />
              </Field>
              <Field label="Phone">
                <input className={fieldClass} value={shareholder.phone} onChange={(e) => updateShareholder(shareholder.id, { phone: e.target.value })} />
              </Field>
              <Field label="BVN or NIN (11 digits)">
                <input className={fieldClass} value={shareholder.bvn} onChange={(e) => updateShareholder(shareholder.id, { bvn: e.target.value.replace(/\D/g, "").slice(0, 11) })} />
              </Field>
              <Field label="Politically exposed person?">
                <select className={fieldClass} value={shareholder.pep} onChange={(e) => updateShareholder(shareholder.id, { pep: e.target.value })}>
                  <option value="">Select</option>
                  <option value="no">No</option>
                  <option value="yes">Yes</option>
                </select>
              </Field>
            </div>
          ))}
          <button type="button" className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-[0.7rem] border border-dashed border-[#9eb0c2] bg-transparent px-3 text-[0.82rem] font-semibold text-[#0b8f75]" onClick={onAddShareholder}>
            + Add another shareholder
          </button>
        </div>
      </div>
      <p className="text-[0.74rem] leading-snug text-[#6b7785]">
        Every director, shareholder and signatory is identity-verified and screened against sanctions and PEP lists. Holders of 5% or more are recorded as beneficial owners.
      </p>
    </div>
  );
}

function StepContacts({
  draft,
  namedDirectors,
  selectDirector,
  updateContact,
  onAdd,
}: {
  draft: VendorOnboardingDraft;
  namedDirectors: Director[];
  selectDirector: (contactId: string, directorId: string) => void;
  updateContact: (id: string, patch: Partial<ContactPerson>) => void;
  onAdd: () => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-[1.3rem] font-semibold text-[#122140] sm:text-[1.55rem]">Designated contact persons</h1>
        <p className="mt-1 text-[0.86rem] leading-snug text-[#5d6b78]">
          Contact person(s) must be principal director(s) of the company. Pick each one from your directors
        </p>
      </div>
      {draft.contacts.map((contact) => (
        <div key={contact.id} className="rounded-[0.9rem] border border-dashed border-[#9eb0c2] p-4">
          <Field label="Director">
            <select
              className={fieldClass}
              value={contact.directorId}
              onChange={(e) => selectDirector(contact.id, e.target.value)}
            >
              <option value="">Select a director</option>
              {namedDirectors.map((director) => (
                <option key={director.id} value={director.id}>
                  {director.fullName}
                </option>
              ))}
            </select>
          </Field>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="Title">
              <input className={fieldClass} placeholder="Enter title" value={contact.title} onChange={(e) => updateContact(contact.id, { title: e.target.value })} />
            </Field>
            <Field label="Full name">
              <input className={fieldClass} placeholder="Enter fullname" value={contact.fullName} onChange={(e) => updateContact(contact.id, { fullName: e.target.value })} />
            </Field>
            <Field label="Position/Role">
              <input className={fieldClass} placeholder="Enter position/role" value={contact.position} onChange={(e) => updateContact(contact.id, { position: e.target.value })} />
            </Field>
            <Field label="Phone">
              <input className={fieldClass} placeholder="Enter phone number" value={contact.phone} onChange={(e) => updateContact(contact.id, { phone: e.target.value })} />
            </Field>
          </div>
          <div className="mt-3 flex flex-col gap-3">
            <Field label="Email">
              <input className={fieldClass} value={contact.email} onChange={(e) => updateContact(contact.id, { email: e.target.value })} />
            </Field>
            <Field label="Residential address">
              <input className={fieldClass} value={contact.address} onChange={(e) => updateContact(contact.id, { address: e.target.value })} />
            </Field>
            <Field label="NIPOST code (11 digits)">
              <input className={fieldClass} value={contact.nipost} onChange={(e) => updateContact(contact.id, { nipost: e.target.value.replace(/\D/g, "").slice(0, 11) })} />
            </Field>
          </div>
        </div>
      ))}
      <button type="button" className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-[0.7rem] border border-dashed border-[#9eb0c2] bg-transparent px-3 text-[0.82rem] font-semibold text-[#0b8f75]" onClick={onAdd}>
        + Add another contact person
      </button>
    </div>
  );
}

function StepBank({
  draft,
  resolveAccount,
}: {
  draft: VendorOnboardingDraft;
  resolveAccount: (bankName: string, accountNumber: string) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-[1.3rem] font-semibold text-[#122140] sm:text-[1.55rem]">Bank information</h1>
        <p className="mt-1 text-[0.86rem] leading-snug text-[#5d6b78]">
          This becomes your Operational Account, where financed funds are available to withdraw.
        </p>
      </div>
      <Field label="Bank name">
        <input
          className={fieldClass}
          placeholder="Enter your bank name"
          value={draft.bankName}
          onChange={(e) => resolveAccount(e.target.value, draft.accountNumber)}
        />
      </Field>
      <Field label="Account number">
        <input
          className={fieldClass}
          placeholder="Enter your account number"
          inputMode="numeric"
          value={draft.accountNumber}
          onChange={(e) => resolveAccount(draft.bankName, e.target.value)}
        />
      </Field>
      <Field label="Account name">
        <input
          className={cn(fieldClass, "bg-[#f4f7fb]")}
          placeholder="Appears automatically once the details are correct"
          value={draft.accountName}
          readOnly
        />
      </Field>
      {draft.accountVerified ? (
        <p className="text-[0.82rem] font-semibold text-[#0b8f75]">Account verified</p>
      ) : null}
    </div>
  );
}

function StepGuarantors({
  draft,
  updateGuarantor,
}: {
  draft: VendorOnboardingDraft;
  updateGuarantor: (index: 0 | 1, patch: Partial<Guarantor>) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-[1.3rem] font-semibold text-[#122140] sm:text-[1.55rem]">Guarantors</h1>
        <p className="mt-1 text-[0.86rem] text-[#5d6b78]">
          Two guarantors are required for every vendor account.
        </p>
      </div>
      {draft.guarantors.map((guarantor, index) => (
        <div key={guarantor.id} className="rounded-[0.9rem] border border-dashed border-[#9eb0c2] p-4">
          <p className="text-[0.86rem] font-semibold text-[#122140]">Guarantor {index + 1}</p>
          <p className="mb-3 text-[0.74rem] text-[#6b7785]">
            Guarantors must be business owners
          </p>
          <div className="flex flex-col gap-3">
            <FileUpload title="Upload NIN slip or card" hint="PDF, JPG or PNG up to 10MB" value={guarantor.ninFile} onChange={(ninFile) => updateGuarantor(index as 0 | 1, { ninFile })} />
            <FileUpload title="Upload utility bill" hint="PDF, JPG or PNG up to 10MB" value={guarantor.utilityFile} onChange={(utilityFile) => updateGuarantor(index as 0 | 1, { utilityFile })} />
            <Field label="Guarantor's company name">
              <input className={fieldClass} value={guarantor.companyName} onChange={(e) => updateGuarantor(index as 0 | 1, { companyName: e.target.value })} />
            </Field>
            <Field label="Company operational address">
              <input className={fieldClass} value={guarantor.companyAddress} onChange={(e) => updateGuarantor(index as 0 | 1, { companyAddress: e.target.value })} />
            </Field>
            <Field label="NIPOST code (11 digits)">
              <input className={fieldClass} value={guarantor.companyNipost} onChange={(e) => updateGuarantor(index as 0 | 1, { companyNipost: e.target.value.replace(/\D/g, "").slice(0, 11) })} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Full name">
                <input className={fieldClass} value={guarantor.fullName} onChange={(e) => updateGuarantor(index as 0 | 1, { fullName: e.target.value })} />
              </Field>
              <Field label="Relationship">
                <input className={fieldClass} value={guarantor.relationship} onChange={(e) => updateGuarantor(index as 0 | 1, { relationship: e.target.value })} />
              </Field>
              <Field label="Phone number">
                <input className={fieldClass} value={guarantor.phone} onChange={(e) => updateGuarantor(index as 0 | 1, { phone: e.target.value })} />
              </Field>
              <Field label="Email">
                <input className={fieldClass} value={guarantor.email} onChange={(e) => updateGuarantor(index as 0 | 1, { email: e.target.value })} />
              </Field>
            </div>
            <Field label="Residential address">
              <input className={fieldClass} value={guarantor.residentialAddress} onChange={(e) => updateGuarantor(index as 0 | 1, { residentialAddress: e.target.value })} />
            </Field>
            <Field label="NIPOST code (11 digits)">
              <input className={fieldClass} value={guarantor.nipost} onChange={(e) => updateGuarantor(index as 0 | 1, { nipost: e.target.value.replace(/\D/g, "").slice(0, 11) })} />
            </Field>
          </div>
        </div>
      ))}
    </div>
  );
}

function StepPin({
  draft,
  hidePin,
  setHidePin,
  update,
}: {
  draft: VendorOnboardingDraft;
  hidePin: boolean;
  setHidePin: (value: boolean) => void;
  update: (patch: Partial<VendorOnboardingDraft>) => void;
}) {
  const weak = draft.pin.length === 4 && isWeakPin(draft.pin);
  const match = draft.pin.length === 4 && draft.confirmPin.length === 4 && draft.pin === draft.confirmPin && !weak;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-[1.3rem] font-semibold text-[#122140] sm:text-[1.55rem]">Create your transaction PIN</h1>
        <p className="mt-1 text-[0.86rem] leading-snug text-[#5d6b78]">
          You&apos;ll enter this PIN to approve money leaving your account. Choose one only you know.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="rounded-full bg-[#eef3f8] px-3 py-1 text-[0.72rem] font-medium text-[#16325a]">
            🔒 Withdraw to your bank
          </span>
          <span className="rounded-full bg-[#eef3f8] px-3 py-1 text-[0.72rem] font-medium text-[#16325a]">
            ⇄ Transfer funds on the platform
          </span>
        </div>
      </div>
      <div>
        <p className="mb-2 text-[0.8rem] font-medium text-[#16325a]">Enter a 4-digit PIN</p>
        <PinBoxes value={draft.pin} hidden={hidePin} onChange={(pin) => update({ pin })} />
      </div>
      <div>
        <p className="mb-2 text-[0.8rem] font-medium text-[#16325a]">Confirm your PIN</p>
        <PinBoxes value={draft.confirmPin} hidden={hidePin} onChange={(confirmPin) => update({ confirmPin })} />
      </div>
      {weak ? (
        <p className="text-[0.78rem] text-[#c47b12]">
          Too easy to guess. Avoid repeats or sequences like 1111 or 1234.
        </p>
      ) : null}
      {match ? <p className="text-[0.82rem] font-semibold text-[#0b8f75]">PINs match</p> : null}
      <button
        type="button"
        className="inline-flex min-h-11 w-fit cursor-pointer items-center border-0 bg-transparent p-0 text-[0.8rem] font-semibold text-[#2f6fbf]"
        onClick={() => setHidePin(!hidePin)}
      >
        {hidePin ? "Show PIN" : "Hide PIN"}
      </button>
      <div className="rounded-[0.8rem] border border-dashed border-[#b7c3cf] px-3.5 py-3 text-[0.74rem] leading-snug text-[#5d6b78]">
        🔒 Never share your PIN. V-I IDF staff will never ask for it by phone, email or chat.
      </div>
    </div>
  );
}

function StepReview({
  items,
  onEdit,
}: {
  items: { label: string; value: string; step: number }[];
  onEdit: (step: number) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div>
        <h1 className="text-[1.3rem] font-semibold text-[#122140] sm:text-[1.55rem]">Review & submit</h1>
        <p className="mt-1 text-[0.86rem] text-[#5d6b78]">Check everything before sending for verification</p>
      </div>
      {items.map((item) => (
        <div key={item.label} className="rounded-[0.9rem] border border-dashed border-[#9eb0c2] px-3.5 py-3 sm:px-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[0.78rem] text-[#6b7785]">{item.label}</p>
              <p className="mt-0.5 break-words text-[0.9rem] font-semibold text-[#122140]">{item.value}</p>
            </div>
            <button
              type="button"
              className="inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center border-0 bg-transparent px-1 py-2 text-[0.78rem] font-semibold text-[#2f6fbf]"
              onClick={() => onEdit(item.step)}
            >
              Edit
            </button>
          </div>
          <div className="mt-2 h-[0.22rem] rounded-full bg-[#0b8f75]" />
        </div>
      ))}
    </div>
  );
}
