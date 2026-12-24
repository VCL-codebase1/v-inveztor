'use client';

import { useActionState } from 'react';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';
import { AUTH_COPY } from '@/lib/auth-copy';
import { resendVerification } from './resend-verification-action';

export function ResendVerificationForm() {
  const [state, action, pending] = useActionState(resendVerification, {});

  return (
    <details className="mt-5" open={state.received || state.error ? true : undefined}>
      <summary className="cursor-pointer text-sm font-semibold text-brand underline">
        Request a new verification email
      </summary>
      {state.received ? (
        <p className="mt-3 text-sm" role="status">
          Request received.
        </p>
      ) : (
        <form action={action} className="mt-4 grid gap-3.5">
          <Field label={AUTH_COPY.emailLabel}>
            <Input
              name="email"
              type="email"
              autoComplete="email"
              placeholder={AUTH_COPY.emailPlaceholder}
              required
            />
          </Field>
          {state.error && (
            <p role="alert" className="text-sm text-danger">
              {state.error}
            </p>
          )}
          <Button type="submit" size="lg" rounded="input" disabled={pending} block>
            {pending ? 'Submitting request…' : 'Request verification email'}
          </Button>
        </form>
      )}
    </details>
  );
}
