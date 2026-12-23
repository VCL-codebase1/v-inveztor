import type { Metadata } from 'next';
import { AuthShell } from '@/components/auth/AuthShell';
import { EmailVerificationForm } from '@/components/auth/EmailVerificationForm';

export const metadata: Metadata = { title: 'Verify email | V-Inveztor' };

export default function VerifyEmailPage() {
  return (
    <main>
      <AuthShell>
        <EmailVerificationForm />
      </AuthShell>
    </main>
  );
}
