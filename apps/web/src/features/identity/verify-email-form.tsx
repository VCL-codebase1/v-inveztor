'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { verifyEmail } from './actions';

export function VerifyEmailForm() {
  const [state, action, pending] = useActionState(
    (_previous: { error?: string; verified?: boolean }, form: FormData) => verifyEmail(form),
    {},
  );

  if (state.verified) {
    return (
      <>
        <p role="status">Email verified successfully.</p>
        <Link href="/profile" prefetch={false}>
          Continue to your account
        </Link>
      </>
    );
  }

  return (
    <form action={action} className="identity-form">
      <label>
        Email verification token
        <input
          name="token"
          type="password"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby="verification-token-hint"
          required
        />
      </label>
      <small id="verification-token-hint" className="identity-hint">
        Paste your single-use verification token.
      </small>
      {state.error && (
        <p className="identity-error" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending}>
        {pending ? 'Verifying…' : 'Verify email'}
      </button>
    </form>
  );
}
