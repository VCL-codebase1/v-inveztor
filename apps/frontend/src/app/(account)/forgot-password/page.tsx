import type { Metadata } from 'next';
import Link from 'next/link';
import { requestPasswordReset } from '@v-inveztor/account/features/identity/actions';
import { EmailRequestForm } from '@v-inveztor/account/features/identity/email-request-form';
import { AuthShell } from '@/components/auth/AuthShell';

export const metadata: Metadata = { title: 'Forgot password | V-Inveztor' };

export default function RecoveryPage() {
  return (
    <main>
      <AuthShell>
        <div className="w-full max-w-[30rem] space-y-4">
          <h2 className="text-lg font-semibold">Forgot password</h2>
          <EmailRequestForm
            requestAction={requestPasswordReset}
            submitLabel="Request password reset"
          />
          <nav aria-label="Account recovery" className="flex flex-wrap gap-4 text-sm">
            <Link href="/reset-password" className="text-brand underline">
              I have a reset token
            </Link>
            <Link href="/login" className="text-brand underline">
              Back to sign in
            </Link>
          </nav>
        </div>
      </AuthShell>
    </main>
  );
}
