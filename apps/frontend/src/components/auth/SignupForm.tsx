"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FormEvent,
  KeyboardEvent,
  MutableRefObject,
  useMemo,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/ui/Button";
import { Field, FieldError, Input, Select } from "@/components/ui/Field";
import { AUTH_COPY } from "@/lib/auth-copy";
import { cn } from "@/lib/cn";
import { ApiError } from "@/lib/api/client";
import { authService } from "@/lib/api/services/auth";

type Mode = "signup" | "signin";
type ResetView = "request" | "confirm";
type IdType = "bvn" | "nin";
type Errors = Partial<Record<string, string>>;

const OTP_LENGTH = 6;

/** Contract: password minLength 12 (RegisterRequest / PasswordResetConfirmRequest). */
function isStrongPassword(value: string) {
  return (
    value.length >= 12 &&
    /[A-Z]/.test(value) &&
    /[a-z]/.test(value) &&
    /\d/.test(value)
  );
}

function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isPhone(value: string) {
  return value.replace(/\D/g, "").length >= 10;
}

/** Contract: phoneNumber is E.164. Local Nigerian numbers (0803...) default to +234. */
function toE164(value: string) {
  const trimmed = value.trim();
  if (trimmed.startsWith("+")) return `+${trimmed.replace(/\D/g, "")}`;
  const digits = trimmed.replace(/\D/g, "");
  if (digits.startsWith("234")) return `+${digits}`;
  return `+234${digits.replace(/^0/, "")}`;
}

/** Contract `details[].field` -> form field key. */
const FIELD_MAP: Record<string, string> = {
  phoneNumber: "phone",
  token: "otp",
  newPassword: "newPassword",
  identifier: "email",
};

function describeError(error: unknown) {
  if (error instanceof ApiError) {
    const fields: Errors = {};
    for (const [field, message] of Object.entries(error.fieldErrors)) {
      fields[FIELD_MAP[field] ?? field] = message;
    }
    const form =
      error.status === 409
        ? "An account with these details already exists. Try signing in."
        : error.status === 429
          ? "Too many attempts. Please wait a moment and try again."
          : error.isRetryable
            ? error.message
            : Object.keys(fields).length
              ? undefined
              : error.message;
    return { ...fields, form } as Errors;
  }
  return { form: "Something went wrong. Please try again." } as Errors;
}

const authLink =
  "inline-flex min-h-11 cursor-pointer items-center border-0 bg-transparent p-0 font-semibold text-brand no-underline";

const otpBoxClass =
  "aspect-square min-h-11 w-full rounded-[var(--radius-input)] border border-[#1f8f86] bg-[#0d2138] text-center text-[1.05rem] font-semibold text-white outline-none focus:outline-2 focus:outline-brand-bar focus:outline-offset-px";

function OtpBoxes({
  otp,
  otpRefs,
  onChange,
  onKeyDown,
  onPaste,
}: {
  otp: string[];
  otpRefs: MutableRefObject<Array<HTMLInputElement | null>>;
  onChange: (index: number, value: string) => void;
  onKeyDown: (index: number, event: KeyboardEvent<HTMLInputElement>) => void;
  onPaste: (value: string) => void;
}) {
  return (
    <div
      className="grid grid-cols-6 gap-2 max-md:gap-1.5"
      role="group"
      aria-label="One-time passcode"
    >
      {otp.map((digit, index) => (
        <input
          key={index}
          ref={(node) => {
            otpRefs.current[index] = node;
          }}
          className={cn(otpBoxClass, !digit && "border-[#1a4a55] bg-[#10243c]")}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={1}
          value={digit}
          aria-label={`Digit ${index + 1}`}
          onChange={(event) => onChange(index, event.target.value)}
          onKeyDown={(event) => onKeyDown(index, event)}
          onPaste={(event) => {
            event.preventDefault();
            onPaste(event.clipboardData.getData("text"));
          }}
        />
      ))}
    </div>
  );
}

export function SignupForm({ initialMode = "signup" }: { initialMode?: Mode }) {
  const router = useRouter();
  const [mode] = useState<Mode>(initialMode);
  const [resetView, setResetView] = useState<ResetView | null>(null);
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [idType, setIdType] = useState<IdType>("bvn");
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    confirm: "",
    terms: false,
    rememberMe: false,
    identityNumber: "",
    pep: "",
    screening: false,
    newPassword: "",
  });

  const progress = useMemo(() => [1, 2, 3].map((item) => item <= step), [step]);
  const otpValue = otp.join("");
  const otpComplete = /^\d{6}$/.test(otpValue);
  const identifier = form.email.trim();

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined, otp: undefined }));
  }

  function resetOtp() {
    setOtp(Array(OTP_LENGTH).fill(""));
  }

  function goToSignIn() {
    setResetView(null);
    setErrors({});
    resetOtp();
    if (mode !== "signin") router.push("/login");
  }

  function validateStepOne() {
    const next: Errors = {};
    if (!form.firstName.trim()) next.firstName = "Enter your first name.";
    if (!form.lastName.trim()) next.lastName = "Enter your last name.";
    if (!isEmail(form.email)) {
      next.email = "Enter a valid email.";
    }
    if (form.phone && form.phone.replace(/\D/g, "").length < 10) {
      next.phone = "Enter a valid phone number.";
    }
    if (!isStrongPassword(form.password)) {
      next.password =
        "Use at least 12 characters, with upper case, lower case and a number.";
    }
    if (form.confirm !== form.password) next.confirm = "Passwords do not match.";
    if (!form.terms) {
      next.terms = "Agree to the Terms of Service and Privacy Policy.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function validateOtp() {
    const next: Errors = {};
    if (!otpComplete) {
      next.otp = "Enter the 6-digit code sent to your email.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function validateIdentity() {
    const next: Errors = {};
    const digits = form.identityNumber.replace(/\D/g, "");
    if (digits.length !== 11) {
      next.identityNumber =
        idType === "bvn"
          ? "Enter your 11-digit Bank Verification Number."
          : "Enter your 11-digit National Identification Number.";
    }
    if (!form.pep) next.pep = "Select a PEP status.";
    if (!form.screening) {
      next.screening = "Agree to sanctions and PEP screening.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function run(action: () => Promise<void>) {
    setSubmitting(true);
    setNotice(null);
    try {
      await action();
    } catch (error) {
      setErrors(describeError(error));
    } finally {
      setSubmitting(false);
    }
  }

  async function resendCode() {
    if (!isEmail(form.email)) return;
    await run(async () => {
      await authService.resendVerification(form.email.trim());
      setNotice("We sent you a new code.");
    });
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    if (resetView === "request") {
      const next: Errors = {};
      if (!isEmail(form.email)) next.email = "Enter a valid email.";
      setErrors(next);
      if (Object.keys(next).length) return;
      await run(async () => {
        await authService.requestPasswordReset(form.email.trim());
        resetOtp();
        setResetView("confirm");
      });
      return;
    }

    if (resetView === "confirm") {
      const next: Errors = {};
      if (!otpComplete) next.otp = "Enter the 6-digit code we sent.";
      if (!form.newPassword) next.newPassword = "Enter your new password.";
      else if (!isStrongPassword(form.newPassword)) {
        next.newPassword =
          "Use at least 12 characters, with upper case, lower case and a number.";
      }
      setErrors(next);
      if (Object.keys(next).length) return;
      await run(async () => {
        await authService.resetPassword(otpValue, form.newPassword);
        goToSignIn();
      });
      return;
    }

    if (mode === "signin") {
      const next: Errors = {};
      if (!isEmail(identifier) && !isPhone(identifier)) {
        next.email = "Enter a valid email or phone number.";
      }
      if (!form.password) next.password = "Enter your password.";
      if (!form.terms) {
        next.terms = "Agree to the Terms of Service and Privacy Policy.";
      }
      setErrors(next);
      if (Object.keys(next).length) return;
      // The contract has no sign-in OTP/MFA step: login returns the session directly.
      await run(async () => {
        await authService.login(
          isEmail(identifier) ? identifier : toE164(identifier),
          form.password,
        );
        router.push("/products");
      });
      return;
    }

    if (step === 1) {
      if (!validateStepOne()) return;
      await run(async () => {
        await authService.register({
          email: form.email.trim(),
          password: form.password,
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          ...(form.phone.trim() ? { phoneNumber: toE164(form.phone) } : {}),
        });
        resetOtp();
        setErrors({});
        setStep(2);
      });
      return;
    }

    if (step === 2) {
      if (!validateOtp()) return;
      await run(async () => {
        await authService.verifyEmail(otpValue);
        setErrors({});
        setStep(3);
      });
      return;
    }

    if (step === 3) {
      if (!validateIdentity()) return;
      // TODO(contract): BVN/NIN capture has no endpoint. Identity verification is
      // submitVerification with uploaded documentIds; blocked on a product decision.
      router.push("/login");
    }
  }

  function handleOtpChange(index: number, value: string) {
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...otp];
    next[index] = digit;
    setOtp(next);
    if (digit && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  }

  function handleOtpKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  }

  function handleOtpPaste(value: string) {
    const digits = value.replace(/\D/g, "").slice(0, OTP_LENGTH).split("");
    if (!digits.length) return;
    const next = Array(OTP_LENGTH)
      .fill("")
      .map((_, index) => digits[index] ?? "");
    setOtp(next);
    const focusAt = Math.min(digits.length, OTP_LENGTH - 1);
    otpRefs.current[focusAt]?.focus();
  }

  const signupTitle =
    step === 1
      ? "Create your account"
      : step === 2
        ? "Verify your email"
        : "Confirm your identity";

  const signupSub =
    step === 1
      ? "Step 1 of 3. You'll choose how to use each product later."
      : step === 2
        ? `Step 2 of 3. Enter the 6-digit code we sent to ${form.email || "your email"}`
        : "Step 3 of 3. One check unlocks every product.";

  const tabIsSignIn = mode === "signin";

  let title = mode === "signin" ? AUTH_COPY.signInTitle : signupTitle;
  let subtitle = mode === "signin" ? AUTH_COPY.signInSubtitle : signupSub;
  let cta: string = mode === "signin" ? AUTH_COPY.signInCta : step === 1 ? "Create account" : step === 2 ? "Verify email" : "Verify identity";
  let ctaDisabled = false;

  if (resetView === "request") {
    title = AUTH_COPY.resetTitle;
    subtitle = AUTH_COPY.resetSubtitle;
    cta = AUTH_COPY.sendResetCode;
  }

  if (resetView === "confirm") {
    title = AUTH_COPY.newPasswordTitle;
    subtitle = AUTH_COPY.newPasswordSubtitle;
    cta = AUTH_COPY.resetPasswordCta;
    ctaDisabled = !otpComplete || !form.newPassword;
  }

  return (
    <div className="w-[min(100%,26.25rem)]">
      <div
        className="grid w-full grid-cols-2 rounded-full border border-brand-bar/55 p-0.5"
        role="tablist"
        aria-label="Account access"
      >
        <Link
          href="/signup"
          role="tab"
          aria-selected={!tabIsSignIn}
          className={cn(
            "inline-flex min-h-11 items-center justify-center rounded-full text-sm font-semibold text-white/88 no-underline",
            !tabIsSignIn && "bg-brand text-[#04131a]",
          )}
        >
          {AUTH_COPY.createAccountTab}
        </Link>
        <Link
          href="/login"
          role="tab"
          aria-selected={tabIsSignIn}
          className={cn(
            "inline-flex min-h-11 items-center justify-center rounded-full text-sm font-semibold text-white/88 no-underline",
            tabIsSignIn && "bg-brand text-[#04131a]",
          )}
        >
          {AUTH_COPY.signInTab}
        </Link>
      </div>

      {mode === "signup" && !resetView ? (
        <div className="my-4 grid w-full grid-cols-3 gap-1.5" aria-hidden="true">
          {progress.map((active, index) => (
            <span
              key={index}
              className={cn("h-0.5 rounded-full bg-white/82", active && "bg-brand")}
            />
          ))}
        </div>
      ) : (
        <div className="my-5" aria-hidden="true" />
      )}

      <h2 className="text-[1.2rem] font-bold text-white">{title}</h2>
      <p className="mt-1.5 max-w-sm text-sm leading-snug text-text-muted/92">
        {subtitle}
      </p>

      <form className="mt-4 grid gap-3.5" onSubmit={onSubmit} noValidate>
        {mode === "signup" && step === 1 && !resetView ? (
          <>
            <div className="grid grid-cols-2 gap-3 max-md:grid-cols-1">
              <Field label="First name" error={errors.firstName}>
                <Input
                  value={form.firstName}
                  placeholder="Enter first name"
                  autoComplete="given-name"
                  onChange={(event) => update("firstName", event.target.value)}
                />
              </Field>
              <Field label="Last name" error={errors.lastName}>
                <Input
                  value={form.lastName}
                  placeholder="Enter last name"
                  autoComplete="family-name"
                  onChange={(event) => update("lastName", event.target.value)}
                />
              </Field>
            </div>
            <Field label="Email" error={errors.email}>
              <Input
                type="email"
                value={form.email}
                placeholder="Enter your email"
                autoComplete="email"
                onChange={(event) => update("email", event.target.value)}
              />
            </Field>
            <Field label="Phone number (optional)" error={errors.phone}>
              <Input
                type="tel"
                value={form.phone}
                placeholder="Enter your phone number"
                autoComplete="tel"
                onChange={(event) => update("phone", event.target.value)}
              />
            </Field>
            <Field label="Enter password" error={errors.password}>
              <Input
                type="password"
                value={form.password}
                placeholder="Enter your password"
                autoComplete="new-password"
                onChange={(event) => update("password", event.target.value)}
              />
            </Field>
            <Field label="Confirm password" error={errors.confirm}>
              <Input
                type="password"
                value={form.confirm}
                placeholder="Confirm your password"
                autoComplete="new-password"
                onChange={(event) => update("confirm", event.target.value)}
              />
            </Field>
            <label className="flex min-h-11 items-start gap-2.5 text-xs leading-snug text-text-soft">
              <input
                type="checkbox"
                className="mt-0.5 accent-brand-bar"
                checked={form.terms}
                onChange={(event) => update("terms", event.target.checked)}
              />
              <span>{AUTH_COPY.terms}</span>
            </label>
            {errors.terms ? <FieldError>{errors.terms}</FieldError> : null}
          </>
        ) : null}

        {mode === "signup" && step === 2 && !resetView ? (
          <>
            <OtpBoxes
              otp={otp}
              otpRefs={otpRefs}
              onChange={handleOtpChange}
              onKeyDown={handleOtpKeyDown}
              onPaste={handleOtpPaste}
            />
            {errors.otp ? <FieldError>{errors.otp}</FieldError> : null}
            <p className="text-sm text-white/82">
              Didn&apos;t get it?{" "}
              <button
                type="button"
                className={authLink}
                disabled={submitting}
                onClick={resendCode}
              >
                Resend code
              </button>
            </p>
          </>
        ) : null}

        {mode === "signup" && step === 3 && !resetView ? (
          <>
            <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Identity document">
              {(["bvn", "nin"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  className={cn(
                    "min-h-11 cursor-pointer rounded-[var(--radius-input)] border border-white/18 bg-[#0d2138] font-semibold text-white/78",
                    idType === type && "border-brand bg-brand/6 text-brand",
                  )}
                  onClick={() => {
                    setIdType(type);
                    update("identityNumber", "");
                    setErrors((current) => ({ ...current, identityNumber: undefined }));
                  }}
                >
                  {type.toUpperCase()}
                </button>
              ))}
            </div>
            <Field
              label={
                idType === "bvn"
                  ? "Bank Verification Number"
                  : "National Identification Number"
              }
              error={errors.identityNumber}
            >
              <Input
                inputMode="numeric"
                value={form.identityNumber}
                placeholder="11 digits"
                maxLength={11}
                onChange={(event) =>
                  update(
                    "identityNumber",
                    event.target.value.replace(/\D/g, "").slice(0, 11),
                  )
                }
              />
            </Field>
            <Field
              label="Are you, or a close family member or associate, a politically exposed person (PEP)?"
              error={errors.pep}
            >
              <Select
                value={form.pep}
                onChange={(event) => update("pep", event.target.value)}
              >
                <option value="">Select</option>
                <option value="no">No</option>
                <option value="yes">Yes</option>
              </Select>
            </Field>
            <label className="flex min-h-11 items-start gap-2.5 text-xs leading-snug text-text-soft">
              <input
                type="checkbox"
                className="mt-0.5 accent-brand-bar"
                checked={form.screening}
                onChange={(event) => update("screening", event.target.checked)}
              />
              <span>
                I agree to my details being screened against sanctions and PEP
                lists, as the law requires.
              </span>
            </label>
            {errors.screening ? <FieldError>{errors.screening}</FieldError> : null}
            <p className="text-[0.68rem] leading-snug text-text-muted/78">
              Used only to confirm who you are, over an encrypted connection. We
              never ask for your PIN, card details or one-time codes here.
            </p>
          </>
        ) : null}

        {mode === "signin" && !resetView ? (
          <>
            <Field label={AUTH_COPY.identifierLabel} error={errors.email}>
              <Input
                type="text"
                value={form.email}
                placeholder={AUTH_COPY.identifierPlaceholder}
                autoComplete="username"
                onChange={(event) => update("email", event.target.value)}
              />
            </Field>
            <Field label={AUTH_COPY.passwordLabel} error={errors.password}>
              <Input
                type="password"
                value={form.password}
                placeholder={AUTH_COPY.passwordPlaceholder}
                autoComplete="current-password"
                onChange={(event) => update("password", event.target.value)}
              />
            </Field>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex min-h-11 items-center gap-2.5 text-xs leading-snug text-text-soft">
                <input
                  type="checkbox"
                  className="accent-brand-bar"
                  checked={form.rememberMe}
                  onChange={(event) => update("rememberMe", event.target.checked)}
                />
                <span>{AUTH_COPY.rememberMe}</span>
              </label>
              <button
                type="button"
                className={authLink}
                onClick={() => {
                  setResetView("request");
                  setErrors({});
                  resetOtp();
                }}
              >
                {AUTH_COPY.forgotPassword}
              </button>
            </div>
            <label className="flex min-h-11 items-start gap-2.5 text-xs leading-snug text-text-soft">
              <input
                type="checkbox"
                className="mt-0.5 accent-brand-bar"
                checked={form.terms}
                onChange={(event) => update("terms", event.target.checked)}
              />
              <span>{AUTH_COPY.terms}</span>
            </label>
            {errors.terms ? <FieldError>{errors.terms}</FieldError> : null}
          </>
        ) : null}

        {resetView === "request" ? (
          <Field label={AUTH_COPY.emailLabel} error={errors.email}>
            <Input
              type="email"
              value={form.email}
              placeholder={AUTH_COPY.emailPlaceholder}
              autoComplete="email"
              onChange={(event) => update("email", event.target.value)}
            />
          </Field>
        ) : null}

        {resetView === "confirm" ? (
          <>
            <OtpBoxes
              otp={otp}
              otpRefs={otpRefs}
              onChange={handleOtpChange}
              onKeyDown={handleOtpKeyDown}
              onPaste={handleOtpPaste}
            />
            {errors.otp ? <FieldError>{errors.otp}</FieldError> : null}
            <Field label={AUTH_COPY.newPasswordLabel} error={errors.newPassword}>
              <Input
                type="password"
                value={form.newPassword}
                placeholder={AUTH_COPY.newPasswordPlaceholder}
                autoComplete="new-password"
                onChange={(event) => update("newPassword", event.target.value)}
              />
            </Field>
          </>
        ) : null}

        {errors.form ? (
          <p role="alert" className="text-sm text-[#ffb4b4]">
            {errors.form}
          </p>
        ) : null}
        {notice ? (
          <p role="status" className="text-sm text-white/82">
            {notice}
          </p>
        ) : null}

        <Button
          type="submit"
          variant="accent"
          size="lg"
          rounded="cta"
          block
          disabled={ctaDisabled || submitting}
        >
          {cta}
        </Button>
      </form>

      {mode === "signup" && step === 1 && !resetView ? (
        <p className="mt-4 text-center text-sm text-white/84">
          Already have an account?{" "}
          <Link href="/login" className={authLink}>
            Sign in
          </Link>
        </p>
      ) : null}

      {mode === "signin" && !resetView ? (
        <p className="mt-4 text-center text-sm text-white/84">
          {AUTH_COPY.noAccount}{" "}
          <Link href="/signup" className={authLink}>
            {AUTH_COPY.signUpLink}
          </Link>
        </p>
      ) : null}

      {resetView ? (
        <p className="mt-4 text-center text-sm">
          <button type="button" className={authLink} onClick={goToSignIn}>
            {AUTH_COPY.backToSignIn}
          </button>
        </p>
      ) : null}
    </div>
  );
}
