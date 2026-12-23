'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';
import { AUTH_COPY } from '@/lib/auth-copy';
import { signUp } from './sign-up-action';

export function SignUpForm() {
  const [state, action, pending] = useActionState(signUp, {});
  const [details, setDetails] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
  });

  return (
    <div className="w-full max-w-[30rem]">
      <nav
        aria-label="Account access"
        className="mb-8 grid grid-cols-2 gap-1 rounded-full border border-[#1f8f86] p-1 text-center text-sm font-semibold"
      >
        <Link
          href="/signup"
          aria-current="page"
          className="rounded-full bg-brand-bar px-2 py-3 text-text-on-brand no-underline"
        >
          {AUTH_COPY.createAccountTab}
        </Link>
        <Link href="/login" className="rounded-full px-2 py-3 text-text-muted no-underline">
          {AUTH_COPY.signInTab}
        </Link>
      </nav>
      <h2 className="text-lg font-semibold">Create your account</h2>
      <form action={action} className="mt-6 grid gap-3.5">
        <div className="grid grid-cols-2 gap-3 max-md:grid-cols-1">
          <Field label="First name">
            <Input
              name="firstName"
              autoComplete="given-name"
              placeholder="Enter first name"
              required
              value={details.firstName}
              onChange={(event) => setDetails({ ...details, firstName: event.target.value })}
            />
          </Field>
          <Field label="Last name">
            <Input
              name="lastName"
              autoComplete="family-name"
              placeholder="Enter last name"
              required
              value={details.lastName}
              onChange={(event) => setDetails({ ...details, lastName: event.target.value })}
            />
          </Field>
        </div>
        <Field label={AUTH_COPY.emailLabel}>
          <Input
            name="email"
            type="email"
            autoComplete="email"
            placeholder={AUTH_COPY.emailPlaceholder}
            required
            value={details.email}
            onChange={(event) => setDetails({ ...details, email: event.target.value })}
          />
        </Field>
        <Field label="Phone number (optional)">
          <Input
            name="phoneNumber"
            type="tel"
            autoComplete="tel"
            placeholder="+2348012345678"
            aria-describedby="signup-phone"
            value={details.phoneNumber}
            onChange={(event) => setDetails({ ...details, phoneNumber: event.target.value })}
          />
          <span id="signup-phone" className="text-xs text-text-muted">
            Use international format with the country code.
          </span>
        </Field>
        <Field label="Enter password">
          <Input
            name="password"
            type="password"
            autoComplete="new-password"
            required
            placeholder="At least 12 characters"
            aria-describedby="signup-password"
          />
          <span id="signup-password" className="text-xs text-text-muted">
            Use at least 12 characters.
          </span>
        </Field>
        <Field label="Confirm password">
          <Input
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            placeholder="Confirm your password"
          />
        </Field>
        {state.error && (
          <p role="alert" className="text-sm text-danger">
            {state.error}
          </p>
        )}
        <Button type="submit" size="lg" rounded="input" disabled={pending} block>
          {pending ? 'Creating account…' : AUTH_COPY.createAccountTab}
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-white/86">
        Have a verification token?{' '}
        <Link href="/verify-email" className="text-brand underline">
          Verify your email
        </Link>
      </p>
      <p className="mt-4 text-center text-sm text-white/86">
        Already have an account?{' '}
        <Link href="/login" className="text-brand underline">
          {AUTH_COPY.signInTab}
        </Link>
      </p>
    </div>
  );
}
