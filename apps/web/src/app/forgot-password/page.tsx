import type { Metadata } from 'next';
import Link from 'next/link';
import { requestPasswordReset } from '../../features/identity/actions';
import { EmailRequestForm } from '../../features/identity/email-request-form';

export const metadata: Metadata = { title: 'Forgot password | V-Inveztor' };

export default function ForgotPassword() {
  return (
    <main
      className="identity-layout identity-single-column"
      aria-labelledby="forgot-password-title"
    >
      <Link href="/" className="identity-brand">
        V-Inveztor
      </Link>
      <section className="sign-in-panel">
        <h1 id="forgot-password-title">Forgot password</h1>
        <EmailRequestForm
          requestAction={requestPasswordReset}
          submitLabel="Request password reset"
        />
        <p>
          Already have a reset token? <Link href="/reset-password">Set a new password</Link>
        </p>
        <p>
          <Link href="/sign-in">Back to sign in</Link>
        </p>
      </section>
    </main>
  );
}
