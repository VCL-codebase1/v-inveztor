import type { Metadata } from 'next';
import { AuthShell } from '@/components/auth/AuthShell';
import { SignInForm } from '@/components/auth/SignInForm';

export const metadata: Metadata = { title: 'Sign in | V-Inveztor' };

export default function LoginPage() {
  return (
    <main>
      <AuthShell>
        <SignInForm />
      </AuthShell>
    </main>
  );
}
