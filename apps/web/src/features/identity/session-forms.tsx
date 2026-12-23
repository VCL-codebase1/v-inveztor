'use client';

import { useActionState, useState } from 'react';
import { renewSession, signIn, signOut, signUp } from './actions';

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
        <input
          name="email"
          placeholder="Enter your email"
          type="email"
          autoComplete="username"
          required
        />
      </label>
      <label>
        Password
        <input
          name="password"
          placeholder="Enter your password"
          type="password"
          autoComplete="current-password"
          required
        />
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

export function SignUpForm() {
  const [details, setDetails] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
  });
  const [state, action, pending] = useActionState(
    async (_previous: { error?: string }, form: FormData) => {
      if (form.get('password') !== form.get('confirmPassword')) {
        return { error: 'Passwords must match.' };
      }
      return sessionLock(() => signUp(form));
    },
    {},
  );

  return (
    <form action={action} className="identity-form">
      <div className="profile-names">
        <label>
          First name
          <input
            name="firstName"
            placeholder="First name"
            value={details.firstName}
            onChange={(event) => setDetails({ ...details, firstName: event.target.value })}
            autoComplete="given-name"
            required
          />
        </label>
        <label>
          Last name
          <input
            name="lastName"
            placeholder="Last name"
            value={details.lastName}
            onChange={(event) => setDetails({ ...details, lastName: event.target.value })}
            autoComplete="family-name"
            required
          />
        </label>
      </div>
      <label>
        Email
        <input
          name="email"
          placeholder="Enter your email"
          value={details.email}
          onChange={(event) => setDetails({ ...details, email: event.target.value })}
          type="email"
          autoComplete="email"
          required
        />
      </label>
      <label>
        Phone number (optional)
        <input
          name="phoneNumber"
          placeholder="+2348012345678"
          value={details.phoneNumber}
          onChange={(event) => setDetails({ ...details, phoneNumber: event.target.value })}
          type="tel"
          autoComplete="tel"
          aria-describedby="sign-up-phone"
        />
      </label>
      <small id="sign-up-phone" className="identity-hint">
        Use international format, such as +2348012345678.
      </small>
      <label>
        Password
        <input
          name="password"
          placeholder="At least 12 characters"
          type="password"
          autoComplete="new-password"
          required
          minLength={12}
          aria-describedby="sign-up-password"
        />
      </label>
      <small id="sign-up-password" className="identity-hint">
        Use at least 12 characters.
      </small>
      <label>
        Confirm password
        <input
          name="confirmPassword"
          placeholder="Re-enter your password"
          type="password"
          autoComplete="new-password"
          required
        />
      </label>
      {state.error && (
        <p className="identity-error" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending}>
        {pending ? 'Creating account…' : 'Create account'}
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
