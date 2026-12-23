import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { SignUpForm } from '../../features/identity/session-forms';
import { getProfile } from '../../lib/identity';
import { readSession } from '../../lib/session';

export const metadata: Metadata = { title: 'Create an account | V-Inveztor' };

export default async function SignUp() {
  const { access } = await readSession();
  if (access && (await getProfile(access)).profile) redirect('/profile');

  return (
    <main className="identity-layout" aria-labelledby="sign-up-title">
      <div className="identity-intro">
        <Link href="/" className="identity-brand">
          V-Inveztor
        </Link>
        <p className="identity-headline">
          Capital for every stage of <span>your journey.</span>
        </p>
      </div>
      <section className="sign-in-panel">
        <h1 id="sign-up-title">Create an account</h1>
        <SignUpForm />
        <p>
          Already have an account? <Link href="/sign-in">Sign in</Link>
        </p>
      </section>
    </main>
  );
}
