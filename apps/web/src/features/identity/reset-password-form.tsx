'use client';

import { useActionState } from 'react';
import { resetPassword } from './actions';

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(
    async (_previous: { error?: string; completed?: boolean }, form: FormData) => {
      if (form.get('newPassword') !== form.get('confirmPassword')) {
        return { error: 'Passwords must match.' };
      }
      return resetPassword(form);
    },
    {},
  );

  if (state.completed) return <p role="status">Password reset. Sign in with your new password.</p>;

  return (
    <form action={action} className="identity-form">
      <label>
        Password reset token
        <input
          name="token"
          type="password"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby="password-reset-token-hint"
          required
        />
      </label>
      <small id="password-reset-token-hint" className="identity-hint">
        Paste your single-use password reset token.
      </small>
      <label>
        New password
        <input
          name="newPassword"
          type="password"
          autoComplete="new-password"
          minLength={12}
          aria-describedby="password-reset-hint"
          required
        />
      </label>
      <small id="password-reset-hint" className="identity-hint">
        Use at least 12 characters.
      </small>
      <label>
        Confirm new password
        <input name="confirmPassword" type="password" autoComplete="new-password" required />
      </label>
      {state.error && (
        <p className="identity-error" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending}>
        {pending ? 'Resetting password…' : 'Reset password'}
      </button>
    </form>
  );
}
