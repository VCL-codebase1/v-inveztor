import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { AccountShell } from '../../../features/identity/account-shell';
import { UploadIntentForm } from '../../../features/verification/upload-intent-form';
import { getProfile } from '../../../lib/identity';
import { readSession } from '../../../lib/session';

export const metadata: Metadata = { title: 'Create upload intent | V-Inveztor' };

async function UploadIntent() {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');

  const { profile, status } = await getProfile(access);
  if (status === 401) redirect('/sign-in?expired=1');
  if (status === 403) {
    return <p role="alert">You do not have permission to create an upload intent.</p>;
  }
  if (!profile) {
    return (
      <>
        <p role="alert">
          {status === 429
            ? 'Too many requests. Wait a moment and try again.'
            : 'Your account could not be loaded.'}
        </p>
        <form action="/verification/upload-intents" method="get">
          <button type="submit" className="identity-secondary">
            Try again
          </button>
        </form>
      </>
    );
  }

  return <UploadIntentForm key={profile.id} profileId={profile.id} />;
}

export default function UploadIntentsPage() {
  return (
    <AccountShell currentPage="verification-upload-intent" title="Create upload intent">
      <Link href="/verification" prefetch={false}>
        Back to verification submissions
      </Link>
      <Suspense fallback={<p role="status">Loading upload intent form…</p>}>
        <UploadIntent />
      </Suspense>
    </AccountShell>
  );
}
