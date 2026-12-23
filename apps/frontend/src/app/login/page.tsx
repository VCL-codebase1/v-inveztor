import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RenewSessionForm } from '@v-inveztor/account/features/identity/session-forms';
import { readSession } from '@v-inveztor/account/lib/session';
import { AuthShell } from '@/components/auth/AuthShell';
import '@v-inveztor/account/styles.css';
import { SignInForm } from '@/components/auth/SignInForm';

export const metadata: Metadata = { title: 'Sign in | V-Inveztor' };

type LoginParams = Promise<{ expired?: string }>;

async function SessionRecovery({ searchParams }: { searchParams: LoginParams }) {
  const { expired } = await searchParams;
  const { refresh } = await readSession();
  return (
    <div className="account-workspace mt-4 space-y-2 text-sm">
      {expired === '1' && (
        <p role="status">
          {refresh
            ? 'Continue your session or sign in again.'
            : 'Your session has ended. Sign in again.'}
        </p>
      )}
      {refresh && <RenewSessionForm />}
    </div>
  );
}

export default function LoginPage({ searchParams }: { searchParams: LoginParams }) {
  return (
    <main>
      <AuthShell>
        <div className="w-full max-w-[30rem]">
          <SignInForm />
          <Suspense>
            <SessionRecovery searchParams={searchParams} />
          </Suspense>
        </div>
      </AuthShell>
    </main>
  );
}
