import type { Metadata } from 'next';
import Link from 'next/link';
import { ResetPasswordForm } from '../../features/identity/reset-password-form';

export const metadata: Metadata = { title: 'Set a new password | V-Inveztor' };

export default function ResetPassword() {
  return (
    <main className="identity-layout reset-password-layout" aria-labelledby="reset-password-title">
      <Link href="/" className="identity-brand">
        V-Inveztor
      </Link>
      <section className="sign-in-panel">
        <h1 id="reset-password-title">Set a new password</h1>
        <ResetPasswordForm />
        <p>
          <Link href="/sign-in">Back to sign in</Link>
        </p>
      </section>
    </main>
  );
}
