import type { Metadata } from 'next';
import Link from 'next/link';
import { ResendVerificationForm } from '../../features/identity/resend-verification-form';
import { VerifyEmailForm } from '../../features/identity/verify-email-form';

export const metadata: Metadata = { title: 'Verify email | V-Inveztor' };

export default function VerifyEmail() {
  return (
    <main className="identity-layout verification-layout" aria-labelledby="verify-email-title">
      <Link href="/" className="identity-brand">
        V-Inveztor
      </Link>
      <section className="sign-in-panel">
        <h1 id="verify-email-title">Verify email</h1>
        <VerifyEmailForm />
        <details className="verification-resend">
          <summary>Request a new verification email</summary>
          <ResendVerificationForm />
        </details>
      </section>
    </main>
  );
}
