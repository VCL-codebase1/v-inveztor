'use client';

import Link from 'next/link';
import { useRef, type ChangeEvent, type ReactNode } from 'react';
import { Logo } from '@/components/ui/Logo';
import { cn } from '@/lib/cn';
import { isWeakPin } from '@/lib/idf-vendor-onboarding';

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

export const fieldClass =
  'h-11 w-full rounded-[0.625rem] border-[1.5px] border-[#0d2242] bg-[#f4f4f4] px-3.5 text-[0.88rem] text-[#0b1526] outline-none placeholder:text-[#8a96a8] focus:border-[#00be9b] focus:bg-white focus:shadow-[0_0_0_3px_rgba(0,190,155,0.16)]';

export const INDUSTRIES = [
  'Distribution & FMCG',
  'Manufacturing',
  'Agriculture',
  'Technology',
  'Healthcare',
  'Logistics',
  'Construction',
  'Retail',
  'Other',
] as const;

export const INDIVIDUAL_FUND_SOURCES = [
  'Salary',
  'Business income',
  'Savings',
  'Investment proceeds',
  'Inheritance',
  'Other',
] as const;

export const CORPORATE_FUND_SOURCES = [
  'Company reserves',
  'Funds investors',
  'Pension contributions',
  'Retained earnings',
  'Other',
] as const;

export function OnboardingField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[0.8rem] font-bold text-[#0b1526]">{label}</span>
      {children}
    </label>
  );
}

export function VerifyBanner({ title, copy }: { title: string; copy: string }) {
  return (
    <div className="rounded-[0.75rem] border border-dashed border-[#edbc00] bg-[#f2f0e2] px-4 py-3.5">
      <p className="text-[0.86rem] font-semibold text-[#0d2242]">{title}</p>
      <p className="mt-1 text-[0.74rem] leading-snug text-[#5c6b7a]">{copy}</p>
      <Link
        href="/products/verification"
        className="mt-2.5 inline-flex min-h-11 items-center rounded-[0.55rem] bg-[#0d2242] px-3.5 text-[0.74rem] font-semibold text-white no-underline"
      >
        Go to verification
      </Link>
    </div>
  );
}

export function FileUpload({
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
      onChange('');
      return;
    }
    if (!ALLOWED_TYPES.includes(file.type) || file.size > MAX_FILE_BYTES) {
      onChange('');
      return;
    }
    onChange(file.name);
  }

  return (
    <button
      type="button"
      className="flex w-full cursor-pointer items-start gap-3 rounded-[0.75rem] border border-dashed border-[#0d2242] bg-transparent px-3.5 py-3 text-left sm:items-center"
      onClick={() => inputRef.current?.click()}
    >
      <span className="grid size-[2.375rem] shrink-0 place-items-center rounded-[0.625rem] bg-[#edf2fa] text-[#0d2242]">
        <svg
          viewBox="0 0 20 20"
          className="size-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <path d="M6 3.5h5.2L15 7.3V16.5H6z" />
          <path d="M11.2 3.5V7.3H15" />
        </svg>
      </span>
      <span className="min-w-0">
        <span className="block text-[0.82rem] leading-snug font-semibold break-words text-[#0b1526]">
          {value || title}
        </span>
        <span className="block text-[0.7rem] text-[#8a96a8]">{hint}</span>
        {value ? <span className="mt-2 block h-1 w-full rounded-full bg-[#e1e8f3]" /> : null}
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

export function PinBoxes({
  value,
  hidden,
  onChange,
}: {
  value: string;
  hidden: boolean;
  onChange: (value: string) => void;
}) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = value.padEnd(4, ' ').slice(0, 4).split('');

  function setDigit(index: number, digit: string) {
    const next = value.split('');
    next[index] = digit;
    const joined = next.join('').replace(/\s/g, '').slice(0, 4);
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
          type={hidden ? 'password' : 'text'}
          className="aspect-square min-h-11 w-full min-w-0 max-w-[2.75rem] flex-1 rounded-[0.7rem] border-[1.5px] border-[#0d2242]/55 bg-white text-center text-[1.05rem] font-semibold text-[#0d2242] outline-none focus:border-[#00be9b] sm:max-w-[3.15rem] sm:text-[1.15rem]"
          onChange={(event) => {
            const next = event.target.value.replace(/\D/g, '').slice(-1);
            setDigit(index, next);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Backspace' && !value[index] && index > 0) {
              refs.current[index - 1]?.focus();
            }
          }}
        />
      ))}
    </div>
  );
}

export function Progress({ step, total }: { step: number; total: number }) {
  const pct = Math.min(100, (step / total) * 100);
  return (
    <div className="relative h-[0.32rem] overflow-visible rounded-full bg-[#d7e3f7]">
      <div className="h-full rounded-full bg-[#0d2242]" style={{ width: `${pct}%` }} />
      <span
        className="absolute top-1/2 -translate-y-1/2 text-[#0d2242]"
        style={{ left: `calc(${pct}% - 0.55rem)` }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 18 18" className="size-[1.15rem] -rotate-[21deg]" fill="none">
          <rect x="3" y="2" width="10" height="13" rx="1.5" fill="#00be9b" />
          <path d="M6 6h4M6 9h4M6 12h2.5" stroke="white" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      </span>
    </div>
  );
}

export function ActionRow({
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
      <div
        className={cn(
          'flex flex-col-reverse gap-3 sm:flex-row sm:items-center',
          step === 1 && 'justify-stretch',
        )}
      >
        {step > 1 ? (
          <button
            type="button"
            className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-[0.75rem] border border-[#00be9b] bg-white px-6 text-[0.9rem] font-bold text-[#0d2242] shadow-[0_10px_12px_rgba(5,172,250,0.12)] sm:w-auto sm:min-w-[7.4rem]"
            onClick={onBack}
          >
            Back
          </button>
        ) : null}
        <button
          type="button"
          className="inline-flex min-h-11 w-full flex-1 cursor-pointer items-center justify-center rounded-[0.75rem] bg-[#0d2242] px-4 text-[0.9rem] font-bold text-white shadow-[0_10px_12px_rgba(5,172,250,0.3)]"
          onClick={onContinue}
        >
          {continueLabel}
        </button>
      </div>
    </div>
  );
}

export function OnboardingFrame({
  step,
  totalSteps,
  title,
  copy,
  illustration,
  children,
  onBackToProducts,
}: {
  step: number;
  totalSteps: number;
  title: string;
  copy: string;
  illustration: string;
  children: ReactNode;
  onBackToProducts: () => void;
}) {
  return (
    <div className="relative flex min-h-dvh flex-col bg-[#f3f6fc] lg:h-dvh lg:overflow-hidden">
      <header className="relative z-20 flex items-center justify-between gap-3 bg-[#0d2242] px-4 pt-[max(0.7rem,env(safe-area-inset-top))] pb-3 text-white shadow-[0_4px_4px_rgba(0,0,0,0.25)] lg:px-8 lg:py-3.5">
        <Logo className="[&_span]:text-[0.55rem] [&_span]:tracking-[0.08em] [&_span]:text-white/75" />
        <button
          type="button"
          className="min-h-11 shrink-0 cursor-pointer border-0 bg-transparent px-0 py-2 text-[0.8rem] font-semibold text-white"
          onClick={onBackToProducts}
        >
          Back to products
        </button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <aside className="relative flex flex-col justify-between overflow-hidden bg-[#0d2242] px-5 py-5 text-white lg:w-[44%] lg:rounded-br-[1.25rem] lg:px-12 lg:py-10">
          <div className="hidden lg:block">
            <div className="inline-flex rounded-[0.55rem] bg-white px-2.5 py-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/products/idf-logo.png" alt="I/DF" className="h-5 w-auto" />
            </div>
            <svg
              className="pointer-events-none absolute top-8 left-0 h-16 w-[11rem] text-[#2f8f86]/70"
              viewBox="0 0 180 64"
              fill="none"
              aria-hidden="true"
            >
              <path d="M0 48c42 0 58-36 110-36" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </div>

          <div className="flex items-start justify-between gap-3 max-[22.5rem]:flex-col lg:block lg:max-w-[20rem] lg:py-8">
            <div className="min-w-0">
              <p className="text-[0.78rem] text-white/70 lg:text-[0.88rem]">
                Step {step} of {totalSteps}
              </p>
              <h2 className="mt-1.5 text-[clamp(1.35rem,5.5vw,1.95rem)] leading-[1.15] font-semibold tracking-[-0.02em] lg:mt-2">
                {title}
              </h2>
              <p className="mt-2 text-[0.84rem] leading-relaxed text-white/72 lg:mt-3 lg:text-[0.88rem]">
                {copy}
              </p>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={illustration}
              alt=""
              className="mt-1 h-14 w-auto shrink-0 object-contain mix-blend-screen max-[22.5rem]:h-12 lg:mt-10 lg:h-[8.5rem]"
            />
          </div>

          <p className="mt-4 hidden text-[0.7rem] text-white/55 lg:block">
            © 2026 Vethancon Technologies
          </p>
        </aside>

        <section className="flex min-h-0 flex-1 px-4 py-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] lg:overflow-y-auto lg:px-16 lg:py-12">
          {children}
        </section>
      </div>
    </div>
  );
}

export function StepShell({
  step,
  totalSteps,
  onSaveLater,
  children,
}: {
  step: number;
  totalSteps: number;
  onSaveLater: () => void;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-[25rem] flex-col sm:max-w-[28rem]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-[0.8rem] text-[#6b7785] sm:mb-5 sm:gap-4">
        <span>
          Step {step} of {totalSteps}
        </span>
        <button
          type="button"
          className="min-h-11 cursor-pointer border-0 bg-transparent px-0 py-2 text-[0.8rem] font-semibold text-[#0d2242]"
          onClick={onSaveLater}
        >
          Save &amp; continue later
        </button>
      </div>
      <Progress step={step} total={totalSteps} />
      <div className="mt-5 sm:mt-7">{children}</div>
    </div>
  );
}

export function StepPin({
  pin,
  confirmPin,
  hidePin,
  setHidePin,
  onChangePin,
  onChangeConfirm,
  intro,
}: {
  pin: string;
  confirmPin: string;
  hidePin: boolean;
  setHidePin: (value: boolean) => void;
  onChangePin: (value: string) => void;
  onChangeConfirm: (value: string) => void;
  intro?: string;
}) {
  const weak = pin.length === 4 && isWeakPin(pin);
  const match = pin.length === 4 && confirmPin.length === 4 && pin === confirmPin && !weak;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-[1.3rem] font-semibold text-[#0d2242] sm:text-[1.45rem]">
          Create your transaction PIN
        </h1>
        <p className="mt-1 text-[0.86rem] leading-snug text-[#5d6b78]">
          {intro ??
            "You'll enter this PIN to approve money leaving your account. Choose one only you know."}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="rounded-full bg-[#eef3f8] px-3 py-1 text-[0.72rem] font-medium text-[#0d2242]">
            🔒 Withdraw to your bank
          </span>
          <span className="rounded-full bg-[#eef3f8] px-3 py-1 text-[0.72rem] font-medium text-[#0d2242]">
            ⇄ Transfer funds on the platform
          </span>
        </div>
      </div>
      <div>
        <p className="mb-2 text-[0.8rem] font-bold text-[#0b1526]">Enter a 4-digit PIN</p>
        <PinBoxes value={pin} hidden={hidePin} onChange={onChangePin} />
      </div>
      <div>
        <p className="mb-2 text-[0.8rem] font-bold text-[#0b1526]">Confirm your PIN</p>
        <PinBoxes value={confirmPin} hidden={hidePin} onChange={onChangeConfirm} />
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
        {hidePin ? 'Show PIN' : 'Hide PIN'}
      </button>
      <div className="rounded-[0.8rem] border border-dashed border-[#b7c3cf] px-3.5 py-3 text-[0.74rem] leading-snug text-[#5d6b78]">
        🔒 Never share your PIN. V-1 IDF staff will never ask for it by phone, email or chat.
      </div>
    </div>
  );
}

export function StepBankFields({
  title,
  copy,
  bankName,
  accountNumber,
  accountName,
  accountVerified,
  onBankName,
  onAccountNumber,
}: {
  title: string;
  copy: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  accountVerified: boolean;
  onBankName: (value: string) => void;
  onAccountNumber: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-[1.3rem] font-semibold text-[#0d2242] sm:text-[1.45rem]">{title}</h1>
        <p className="mt-1 text-[0.86rem] leading-snug text-[#5d6b78]">{copy}</p>
      </div>
      <OnboardingField label="Bank name">
        <input
          className={fieldClass}
          placeholder="Enter your bank name"
          value={bankName}
          onChange={(e: ChangeEvent<HTMLInputElement>) => onBankName(e.target.value)}
        />
      </OnboardingField>
      <OnboardingField label="Account number">
        <input
          className={fieldClass}
          placeholder="Enter your account number"
          inputMode="numeric"
          value={accountNumber}
          onChange={(e: ChangeEvent<HTMLInputElement>) => onAccountNumber(e.target.value)}
        />
      </OnboardingField>
      <OnboardingField label="Account name">
        <input
          className={cn(fieldClass, 'bg-[#edf2fa]')}
          placeholder="Appears automatically once the details are correct"
          value={accountName}
          readOnly
        />
      </OnboardingField>
      {accountVerified ? (
        <p className="text-[0.82rem] font-semibold text-[#0b8f75]">Account verified</p>
      ) : null}
    </div>
  );
}

export function StepReviewList({
  items,
  onEdit,
  title = 'Review & submit',
  subtitle = 'Check everything before sending for verification',
  agreement,
  agreed,
  onAgree,
}: {
  items: { label: string; value: string; step: number }[];
  onEdit: (step: number) => void;
  title?: string;
  subtitle?: string;
  agreement?: string;
  agreed?: boolean;
  onAgree?: (value: boolean) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div>
        <h1 className="text-[1.3rem] font-semibold text-[#0d2242] sm:text-[1.45rem]">{title}</h1>
        <p className="mt-1 text-[0.86rem] text-[#5d6b78]">{subtitle}</p>
      </div>
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-[0.9rem] border border-dashed border-[#9eb0c2] px-3.5 py-3 sm:px-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[0.72rem] tracking-[0.04em] text-[#6b7785] uppercase">
                {item.label}
              </p>
              <p className="mt-0.5 break-words text-[0.9rem] font-semibold text-[#0d2242]">
                {item.value}
              </p>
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
      {agreement && onAgree ? (
        <label className="mt-2 flex min-h-11 items-start gap-2.5 text-[0.8rem] leading-snug text-[#16325a]">
          <input
            type="checkbox"
            className="mt-0.5 size-4 shrink-0"
            checked={Boolean(agreed)}
            onChange={(e) => onAgree(e.target.checked)}
          />
          <span>{agreement}</span>
        </label>
      ) : null}
    </div>
  );
}

export function SubmittedView({
  copy,
  bullets,
  minInvestment,
  onLogin,
  ctaLabel = 'Login',
}: {
  copy: string;
  bullets?: string[];
  minInvestment?: string;
  onLogin: () => void;
  ctaLabel?: string;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-1 py-6 text-center sm:px-4 sm:py-10">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/onboarding/submitted.png"
        alt=""
        className="size-[7.25rem] rounded-full object-cover shadow-[0_0_1.8rem_rgba(56,149,255,0.45)] sm:size-[9.5rem]"
      />
      <h1 className="mt-5 text-[1.35rem] font-semibold text-[#0d2242] sm:mt-7 sm:text-[1.55rem]">
        Submitted for verification
      </h1>
      <p className="mt-2 max-w-[28rem] text-[0.86rem] leading-relaxed text-[#5d6b78]">{copy}</p>
      {bullets?.length ? (
        <ul className="mt-4 max-w-[26rem] space-y-2 text-left text-[0.8rem] leading-snug text-[#5d6b78]">
          {bullets.map((bullet) => (
            <li key={bullet} className="flex gap-2">
              <span className="mt-1 size-1.5 shrink-0 rounded-full bg-[#0b8f75]" />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {minInvestment ? (
        <p className="mt-3 max-w-[26rem] text-[0.8rem] text-[#5d6b78]">
          Once verified, fund your wallet. The minimum is {minInvestment}.
        </p>
      ) : null}
      <span className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#f8edc8] px-3.5 py-1.5 text-[0.76rem] font-semibold text-[#8a6a12]">
        <span aria-hidden="true">ⓘ</span>
        Verification pending
      </span>
      <button
        type="button"
        className="mt-8 inline-flex min-h-11 w-full max-w-[18rem] cursor-pointer items-center justify-center rounded-[0.75rem] bg-[#0d2242] text-[0.92rem] font-semibold text-white"
        onClick={onLogin}
      >
        {ctaLabel}
      </button>
    </div>
  );
}

export function resolveAccountName(bankName: string, accountNumber: string, fallbackName: string) {
  const digits = accountNumber.replace(/\D/g, '').slice(0, 10);
  const verified = bankName.trim().length > 1 && digits.length === 10;
  return {
    accountNumber: digits,
    accountName: verified ? fallbackName.trim() || 'Verified account holder' : '',
    accountVerified: verified,
  };
}
