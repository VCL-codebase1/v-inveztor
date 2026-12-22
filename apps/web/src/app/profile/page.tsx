import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { ProfileForm } from '../../features/identity/profile-form';
import { SignOutForm } from '../../features/identity/session-forms';
import { getProfile } from '../../lib/identity';
import { readSession } from '../../lib/session';

export const metadata: Metadata = { title: 'Profile | V-Inveztor' };

async function AuthenticatedProfile() {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');

  const { profile, status } = await getProfile(access);
  if (status === 401) redirect('/sign-in?expired=1');

  return (
    <div className="account-shell">
      <a className="skip-link" href="#profile-content">
        Skip to content
      </a>
      <aside className="account-sidebar">
        <Link href="/" className="identity-brand">
          V-Inveztor
        </Link>
        <nav aria-label="Account">
          <Link href="/profile" aria-current="page">
            Profile
          </Link>
        </nav>
      </aside>
      <main id="profile-content" className="account-main" tabIndex={-1}>
        <header className="account-header">
          <h1>Your profile</h1>
          <SignOutForm />
        </header>
        {profile ? (
          <>
            {profile.emailVerified === false && (
              <p>
                Email verification pending. <Link href="/verify-email">Verify email</Link>
              </p>
            )}
            <ProfileForm
              key={profile.id}
              profile={{
                id: profile.id,
                email: profile.email,
                firstName: profile.firstName,
                lastName: profile.lastName,
                phoneNumber: profile.phoneNumber,
              }}
            />
          </>
        ) : status === 403 ? (
          <p role="alert">You do not have permission to view this profile.</p>
        ) : (
          <div>
            <p role="alert">
              {status === 429
                ? 'Too many requests. Wait a moment and try again.'
                : 'Your profile could not be loaded.'}
            </p>
            <a href="/profile">Try again</a>
          </div>
        )}
      </main>
    </div>
  );
}

export default function Profile() {
  return (
    <Suspense
      fallback={
        <main className="account-loading">
          <p role="status">Loading profile…</p>
        </main>
      }
    >
      <AuthenticatedProfile />
    </Suspense>
  );
}
