import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { SignUpForm } from '../../features/identity/session-forms';
import { AccountEntryLayout } from '../../features/identity/account-entry-layout';
import { getProfile } from '../../lib/identity';
import { readSession } from '../../lib/session';

export const metadata: Metadata = { title: 'Create an account | V-Inveztor' };

export default async function SignUp() {
  const { access } = await readSession();
  if (access && (await getProfile(access)).profile) redirect('/profile');

  return (
    <AccountEntryLayout route="sign-up" titleId="sign-up-title">
      <h1 id="sign-up-title">Create your account</h1>
      <SignUpForm />
      <p>
        Already have an account? <Link href="/sign-in">Sign in</Link>
      </p>
    </AccountEntryLayout>
  );
}
