'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';
import { AUTH_COPY } from '@/lib/auth-copy';
import { ResendVerificationForm } from './ResendVerificationForm';
import { verifyEmail } from './verify-email-action';

export function EmailVerificationForm() {
  const [state, action, pending] = useActionState(verifyEmail, {});

  return (
    <section className="w-full max-w-[30rem]" aria-labelledby="verify-email-title">
      <nav
        aria-label="Account access"
        className="mb-8 grid grid-cols-2 gap-1 rounded-full border border-[#1f8f86] p-1 text-center text-sm font-semibold"
      >
        <Link href="/signup" className="rounded-full px-2 py-3 text-text-muted no-underline">
          {AUTH_COPY.createAccountTab}
        </Link>
        <Link href="/login" className="rounded-full px-2 py-3 text-text-muted no-underline">
          {AUTH_COPY.signInTab}
        </Link>
      </nav>
      <h2 id="verify-email-title" className="text-lg font-semibold">
        Verify your email
      </h2>
      {state.verified ? (
        <div className="mt-4 grid gap-4">
          <p role="status">Email verified successfully.</p>
          <a href={state.profileHref} className="text-brand underline">
            Continue to your account
          </a>
        </div>
      ) : (
        <>
          <form action={action} className="mt-4 grid gap-3.5">
            <Field label="Email verification token">
              <Input
                name="token"
                type="password"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-describedby="email-verification-hint"
                required
              />
              <span id="email-verification-hint" className="text-xs text-text-muted">
                Paste your single-use verification token.
              </span>
            </Field>
            {state.error && (
              <p role="alert" className="text-sm text-danger">
                {state.error}
              </p>
            )}
            <Button type="submit" size="lg" rounded="input" disabled={pending} block>
              {pending ? 'Verifying…' : 'Verify email'}
            </Button>
          </form>
          <ResendVerificationForm />
        </>
      )}
    </section>
  );
}
