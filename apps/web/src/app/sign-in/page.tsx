import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { RenewSessionForm, SignInForm } from '../../features/identity/session-forms';
import { getProfile } from '../../lib/identity';
import { readSession } from '../../lib/session';

export const metadata: Metadata = { title: 'Sign in | V-Inveztor' };

export default async function SignIn({
  searchParams,
}: {
  searchParams: Promise<{ expired?: string }>;
}) {
  const { access, refresh } = await readSession();
  const { expired } = await searchParams;
  if (access && !expired) {
    const { profile } = await getProfile(access);
    if (profile) redirect('/profile');
  }

  return (
    <main className="identity-layout" aria-labelledby="sign-in-title">
      <div className="identity-intro">
        <Link href="/" className="identity-brand">
          V-Inveztor
        </Link>
        <p className="identity-headline">
          Capital for every stage of <span>your journey.</span>
        </p>
      </div>
      <section className="sign-in-panel">
        <h1 id="sign-in-title">Sign in</h1>
        {expired === '1' && (
          <p role="status">
            {refresh
              ? 'Continue your session or sign in again.'
              : 'Your session has ended. Sign in again.'}
          </p>
        )}
        <SignInForm />
        <p>
          <Link href="/forgot-password">Forgot password?</Link>
        </p>
        {refresh && <RenewSessionForm />}
        <p>
          Have a password reset token? <Link href="/reset-password">Set a new password</Link>
        </p>
        <p>
          New to V-Inveztor? <Link href="/sign-up">Create an account</Link>
        </p>
      </section>
    </main>
  );
}
