'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';
import { AUTH_COPY } from '@/lib/auth-copy';
import { signIn } from './sign-in-action';

export function SignInForm() {
  const [state, action, pending] = useActionState(signIn, {});

  return (
    <div className="w-full max-w-[30rem]">
      <nav
        aria-label="Account access"
        className="mb-8 grid grid-cols-2 gap-1 rounded-full border border-[#1f8f86] p-1 text-center text-sm font-semibold"
      >
        <Link href="/signup" className="rounded-full px-2 py-3 text-text-muted no-underline">
          {AUTH_COPY.createAccountTab}
        </Link>
        <Link
          href="/login"
          aria-current="page"
          className="rounded-full bg-brand-bar px-2 py-3 text-text-on-brand no-underline"
        >
          {AUTH_COPY.signInTab}
        </Link>
      </nav>
      <h2 className="text-lg font-semibold">{AUTH_COPY.signInTitle}</h2>
      <p className="mt-2 text-sm text-white/86">{AUTH_COPY.signInSubtitle}</p>

      <form action={action} className="mt-6 grid gap-4">
        <Field label={AUTH_COPY.emailLabel}>
          <Input
            name="email"
            type="email"
            autoComplete="username"
            placeholder={AUTH_COPY.emailPlaceholder}
            required
          />
        </Field>
        <Field label={AUTH_COPY.passwordLabel}>
          <Input
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder={AUTH_COPY.passwordPlaceholder}
            required
          />
        </Field>
        <a href="/forgot-password" className="justify-self-end text-sm text-brand underline">
          {AUTH_COPY.forgotPassword}
        </a>
        {state.error && (
          <p role="alert" className="text-sm text-danger">
            {state.error}
          </p>
        )}
        <Button type="submit" size="lg" rounded="input" disabled={pending} block>
          {pending ? 'Signing in…' : AUTH_COPY.signInCta}
        </Button>
      </form>

      <p className="mt-4 text-center text-sm text-white/86">
        {AUTH_COPY.noAccount}{' '}
        <Link href="/signup" className="text-brand underline">
          {AUTH_COPY.signUpLink}
        </Link>
      </p>
    </div>
  );
}
