import type { Metadata } from 'next';
import { AuthShell } from '@/components/auth/AuthShell';
import { SignUpForm } from '@/components/auth/AccountRegistrationForm';

export const metadata: Metadata = { title: 'Create an account | V-Inveztor' };

export default function SignupPage() {
  return (
    <main>
      <AuthShell>
        <SignUpForm />
      </AuthShell>
    </main>
  );
}
