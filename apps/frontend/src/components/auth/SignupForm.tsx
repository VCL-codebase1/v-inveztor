"use client";

import { FormEvent, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";

type Mode = "signup" | "signin";

type Errors = Partial<Record<string, string>>;

const accountTypes = ["Individual", "SME", "Corporate", "Entrepreneur"];

export function SignupForm({ initialMode = "signup" }: { initialMode?: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [step, setStep] = useState(1);
  const [done, setDone] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirm: "",
    terms: false,
    accountType: "SME",
  });

  const progress = useMemo(() => [1, 2, 3].map((item) => item <= step), [step]);

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function validateStepOne() {
    const next: Errors = {};
    if (!form.name.trim()) next.name = "Enter your full name or company name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = "Enter a valid email.";
    if (form.phone.replace(/\D/g, "").length < 10) next.phone = "Enter a valid phone number.";
    if (form.password.length < 8) next.password = "Use at least 8 characters.";
    if (form.confirm !== form.password) next.confirm = "Passwords do not match.";
    if (!form.terms) next.terms = "Agree to the Terms of Service and Privacy Policy.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (mode === "signin") {
      const next: Errors = {};
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = "Enter a valid email.";
      if (!form.password) next.password = "Enter your password.";
      setErrors(next);
      if (Object.keys(next).length === 0) setDone(true);
      return;
    }

    if (step === 1 && !validateStepOne()) return;
    if (step < 3) {
      setStep((value) => value + 1);
      return;
    }
    setDone(true);
  }

  return (
    <div className="auth-card">
      <div className="auth-tabs" role="tablist" aria-label="Account access">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signup"}
          onClick={() => {
            setMode("signup");
            setDone(false);
            setErrors({});
          }}
        >
          Create account
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signin"}
          onClick={() => {
            setMode("signin");
            setDone(false);
            setErrors({});
          }}
        >
          Sign in
        </button>
      </div>

      {mode === "signup" ? (
        <div className="auth-progress" aria-hidden="true">
          {progress.map((active, index) => (
            <span key={index} className={active ? "is-active" : undefined} />
          ))}
        </div>
      ) : (
        <div style={{ height: "1.1rem" }} />
      )}

      {done ? (
        <div>
          <h2>{mode === "signin" ? "Signed in" : "Account created"}</h2>
          <p className="sub">
            {mode === "signin"
              ? "Your sign-in details were accepted for this preview."
              : "Your V-Inveztor login is ready. You can choose how to use each product next."}
          </p>
          <div style={{ marginTop: "1.1rem" }}>
            <Button href="/" block>
              Continue to the marketplace
            </Button>
          </div>
        </div>
      ) : (
        <>
          <h2>{mode === "signin" ? "Sign in to your account" : "Create your account"}</h2>
          <p className="sub">
            {mode === "signin"
              ? "Use the email and password for your V-Inveztor login."
              : `Step ${step} of 3. You'll choose how to use each product later.`}
          </p>
          <form className="auth-form" onSubmit={onSubmit} noValidate>
            {mode === "signup" && step === 1 ? (
              <>
                <Field label="Full name" error={errors.name}>
                  <Input
                    value={form.name}
                    placeholder="Enter your company name"
                    autoComplete="name"
                    onChange={(event) => update("name", event.target.value)}
                  />
                </Field>
                <Field label="Email" error={errors.email}>
                  <Input
                    type="email"
                    value={form.email}
                    placeholder="Enter your email"
                    autoComplete="email"
                    onChange={(event) => update("email", event.target.value)}
                  />
                </Field>
                <Field label="Phone number" error={errors.phone}>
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
                <label className="vi-check">
                  <input
                    type="checkbox"
                    checked={form.terms}
                    onChange={(event) => update("terms", event.target.checked)}
                  />
                  <span>
                    I agree to the Terms of Service and Privacy Policy, including how my
                    identity data is processed.
                  </span>
                </label>
                {errors.terms ? <span className="vi-error">{errors.terms}</span> : null}
              </>
            ) : null}

            {mode === "signup" && step === 2 ? (
              <div className="choice-grid">
                {accountTypes.map((type) => (
                  <label key={type}>
                    <input
                      type="radio"
                      name="accountType"
                      checked={form.accountType === type}
                      onChange={() => update("accountType", type)}
                    />
                    {type}
                  </label>
                ))}
              </div>
            ) : null}

            {mode === "signup" && step === 3 ? (
              <div className="sub">
                <p>
                  <strong>{form.name}</strong>
                </p>
                <p>{form.email}</p>
                <p>{form.phone}</p>
                <p>Account type: {form.accountType}</p>
              </div>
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

            <Button type="submit" size="lg" block>
              {mode === "signin"
                ? "Sign in"
                : step === 3
                  ? "Create account"
                  : step === 1
                    ? "Create account"
                    : "Continue"}
            </Button>
          </form>
          <p className="auth-switch">
            {mode === "signup" ? (
              <>
                Already have an account?{" "}
                <button type="button" onClick={() => setMode("signin")}>
                  Sign in
                </button>
              </>
            ) : (
              <>
                Need an account?{" "}
                <button type="button" onClick={() => setMode("signup")}>
                  Create account
                </button>
              </>
            )}
          </p>
        </>
      )}
    </div>
  );
}
