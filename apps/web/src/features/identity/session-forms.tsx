'use client';

import { useActionState } from 'react';
import { renewSession, signIn, signOut } from './actions';

async function sessionLock<T>(action: () => Promise<T>) {
  return navigator.locks ? navigator.locks.request('inveztor-session', action) : action();
}

export function SignInForm() {
  const [state, action, pending] = useActionState(
    (_previous: { error?: string }, form: FormData) => sessionLock(() => signIn(form)),
    {},
  );

  return (
    <form action={action} className="identity-form">
      <label>
        Email
        <input name="email" type="email" autoComplete="username" required />
      </label>
      <label>
        Password
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {state.error && (
        <p className="identity-error" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending}>
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  );
}

export function RenewSessionForm() {
  const [state, action, pending] = useActionState(async () => {
    if (!navigator.locks) return { error: 'Sign in again to start a new session.' };
    return sessionLock(renewSession);
  }, {});

  return (
    <form action={action} className="identity-form renewal-form">
      {state.error && (
        <p className="identity-error" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" className="identity-secondary" disabled={pending}>
        {pending ? 'Continuing…' : 'Continue session'}
      </button>
    </form>
  );
}

export function SignOutForm() {
  const [state, action, pending] = useActionState(() => sessionLock(signOut), { error: '' } as {
    error?: string;
  });
  return (
    <form action={action} className="sign-out-form">
      <button type="submit" className="identity-secondary" disabled={pending}>
        {pending ? 'Signing out…' : 'Sign out'}
      </button>
      {state.error && (
        <p className="identity-error" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}
