"use client";

import {
  FormEvent,
  KeyboardEvent,
  useMemo,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/ui/Button";
import { Field, FieldError, Input, Select } from "@/components/ui/Field";
import { cn } from "@/lib/cn";

type Mode = "signup" | "signin";
type IdType = "bvn" | "nin";
type Errors = Partial<Record<string, string>>;

const OTP_LENGTH = 6;

function isStrongPassword(value: string) {
  return (
    value.length >= 10 &&
    /[A-Z]/.test(value) &&
    /[a-z]/.test(value) &&
    /\d/.test(value)
  );
}

const authLink =
  "cursor-pointer border-0 bg-transparent p-0 font-semibold text-brand underline underline-offset-[0.15em]";

export function SignupForm({ initialMode = "signup" }: { initialMode?: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [step, setStep] = useState(1);
  const [done, setDone] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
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
    identityNumber: "",
    pep: "",
    screening: false,
  });

  const progress = useMemo(() => [1, 2, 3].map((item) => item <= step), [step]);
  const otpValue = otp.join("");

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function switchMode(next: Mode) {
    setMode(next);
    setDone(false);
    setErrors({});
    setStep(1);
    setOtp(Array(OTP_LENGTH).fill(""));
  }

  function validateStepOne() {
    const next: Errors = {};
    if (!form.firstName.trim()) next.firstName = "Enter your first name.";
    if (!form.lastName.trim()) next.lastName = "Enter your last name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      next.email = "Enter a valid email.";
    }
    if (form.phone && form.phone.replace(/\D/g, "").length < 10) {
      next.phone = "Enter a valid phone number.";
    }
    if (!isStrongPassword(form.password)) {
      next.password =
        "Use at least 10 characters, with upper case, lower case and a number.";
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
    if (!/^\d{6}$/.test(otpValue)) {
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

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (mode === "signin") {
      const next: Errors = {};
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
        next.email = "Enter a valid email.";
      }
      if (!form.password) next.password = "Enter your password.";
      setErrors(next);
      if (Object.keys(next).length === 0) setDone(true);
      return;
    }

    if (step === 1 && !validateStepOne()) return;
    if (step === 2 && !validateOtp()) return;
    if (step === 3) {
      if (!validateIdentity()) return;
      setDone(true);
      return;
    }

    setErrors({});
    setStep((value) => value + 1);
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

  return (
    <div className="w-[min(100%,26.75rem)]">
      <div
        className="mt-16 grid w-[min(100%,38.5rem)] grid-cols-2 rounded-full border border-brand-bar/55 p-0.5"
        role="tablist"
        aria-label="Account access"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signup"}
          onClick={() => switchMode("signup")}
          className={cn(
            "min-h-[2.35rem] cursor-pointer rounded-full border-0 bg-transparent text-sm font-semibold text-white/88",
            mode === "signup" && "bg-brand text-[#04131a]",
          )}
        >
          Create account
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signin"}
          onClick={() => switchMode("signin")}
          className={cn(
            "min-h-[2.35rem] cursor-pointer rounded-full border-0 bg-transparent text-sm font-semibold text-white/88",
            mode === "signin" && "bg-brand text-[#04131a]",
          )}
        >
          Sign in
        </button>
      </div>

      {mode === "signup" ? (
        <div className="my-4 grid w-full grid-cols-3 gap-1.5" aria-hidden="true">
          {progress.map((active, index) => (
            <span
              key={index}
              className={cn("h-0.5 rounded-full bg-white/82", active && "bg-brand")}
            />
          ))}
        </div>
      ) : (
        <div className="invisible my-4 grid w-full grid-cols-3 gap-1.5" aria-hidden="true" />
      )}

      {done ? (
        <div>
          <h2 className="text-[1.2rem] font-bold text-white">
            {mode === "signin" ? "Signed in" : "Identity verified"}
          </h2>
          <p className="mt-1.5 max-w-sm text-sm leading-snug text-text-muted/92">
            {mode === "signin"
              ? "Your sign-in details were accepted for this preview."
              : "Your V-Inveztor login is ready. You can choose how to use each product next."}
          </p>
          <div className="mt-4 grid gap-3.5">
            <Button href="/dashboard" variant="accent" size="lg" block>
              Continue to the dashboard
            </Button>
          </div>
        </div>
      ) : (
        <>
          <h2 className="text-[1.2rem] font-bold text-white">
            {mode === "signin" ? "Sign in to your account" : signupTitle}
          </h2>
          <p className="mt-1.5 max-w-sm text-sm leading-snug text-text-muted/92">
            {mode === "signin"
              ? "Use the email and password for your V-Inveztor login."
              : signupSub}
          </p>

          <form className="mt-4 grid gap-3.5" onSubmit={onSubmit} noValidate>
            {mode === "signup" && step === 1 ? (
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
                <label className="flex items-start gap-2.5 text-xs leading-snug text-text-soft">
                  <input
                    type="checkbox"
                    className="mt-0.5 accent-brand-bar"
                    checked={form.terms}
                    onChange={(event) => update("terms", event.target.checked)}
                  />
                  <span>
                    I agree to the Terms of Service and Privacy Policy, including how
                    my identity data is processed.
                  </span>
                </label>
                {errors.terms ? <FieldError>{errors.terms}</FieldError> : null}
              </>
            ) : null}

            {mode === "signup" && step === 2 ? (
              <>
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
                      className="aspect-square min-h-[2.85rem] w-full rounded-[0.7rem] border border-[#1f8f86] bg-[#0d2138] text-center text-[1.05rem] font-semibold text-white outline-none focus:outline-2 focus:outline-brand-bar focus:outline-offset-px max-md:min-h-[2.55rem]"
                      type="text"
                      inputMode="numeric"
                      autoComplete={index === 0 ? "one-time-code" : "off"}
                      maxLength={1}
                      value={digit}
                      aria-label={`Digit ${index + 1}`}
                      onChange={(event) => handleOtpChange(index, event.target.value)}
                      onKeyDown={(event) => handleOtpKeyDown(index, event)}
                      onPaste={(event) => {
                        event.preventDefault();
                        handleOtpPaste(event.clipboardData.getData("text"));
                      }}
                    />
                  ))}
                </div>
                {errors.otp ? <FieldError>{errors.otp}</FieldError> : null}
                <p className="text-sm text-white/82">
                  Didn&apos;t get it?{" "}
                  <button type="button" className={authLink}>
                    Resend code
                  </button>
                </p>
              </>
            ) : null}

            {mode === "signup" && step === 3 ? (
              <>
                <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Identity document">
                  {(["bvn", "nin"] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      className={cn(
                        "min-h-[2.65rem] cursor-pointer rounded-[0.7rem] border border-white/18 bg-[#0d2138] font-semibold text-white/78",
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
                <label className="flex items-start gap-2.5 text-xs leading-snug text-text-soft">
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

            {mode === "signin" ? (
              <>
                <Field label="Email" error={errors.email}>
                  <Input
                    type="email"
                    value={form.email}
                    placeholder="Enter your email"
                    autoComplete="email"
                    onChange={(event) => update("email", event.target.value)}
                  />
                </Field>
                <Field label="Password" error={errors.password}>
                  <Input
                    type="password"
                    value={form.password}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    onChange={(event) => update("password", event.target.value)}
                  />
                </Field>
              </>
            ) : null}

            <Button type="submit" variant="accent" size="md" rounded="xl">
              {mode === "signin"
                ? "Sign in"
                : step === 1
                  ? "Create account"
                  : step === 2
                    ? "Verify email"
                    : "Verify identity"}
            </Button>
          </form>

          {mode === "signup" && step === 1 ? (
            <p className="mt-4 text-center text-sm text-white/84">
              Already have an account?{" "}
              <button type="button" className={authLink} onClick={() => switchMode("signin")}>
                Sign in
              </button>
            </p>
          ) : null}

          {mode === "signin" ? (
            <p className="mt-4 text-center text-sm text-white/84">
              Need an account?{" "}
              <button type="button" className={authLink} onClick={() => switchMode("signup")}>
                Create account
              </button>
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
