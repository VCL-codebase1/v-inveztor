import type { Metadata } from 'next';
import Link from 'next/link';
import { ResetPasswordForm } from '@v-inveztor/account/features/identity/reset-password-form';
import { AuthShell } from '@/components/auth/AuthShell';

export const metadata: Metadata = { title: 'Set a new password | V-Inveztor' };

export default function RecoveryPage() {
  return (
    <main>
      <AuthShell>
        <div className="w-full max-w-[30rem] space-y-4">
          <h2 className="text-lg font-semibold">Set a new password</h2>
          <ResetPasswordForm />
          <nav aria-label="Account recovery" className="flex flex-wrap gap-4 text-sm">
            <Link href="/login" className="text-brand underline">
              Back to sign in
            </Link>
          </nav>
        </div>
      </AuthShell>
    </main>
  );
}
