import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { AccountShell } from '../../../features/identity/account-shell';
import { listMySessions } from '../../../lib/identity';
import { readSession } from '../../../lib/session';

export const metadata: Metadata = { title: 'Active sessions | V-Inveztor' };

type SearchParams = Promise<{ cursor?: string | string[] }>;

const lastActive = new Intl.DateTimeFormat('en', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
});

function sessionLabel(userAgent?: string | null) {
  if (!userAgent) return 'Device unknown';
  if (/Edg(?:e|A|iOS)?\//i.test(userAgent)) return 'Microsoft Edge';
  if (/(?:Firefox|FxiOS)\//i.test(userAgent)) return 'Firefox';
  if (/(?:Chrome|CriOS)\//i.test(userAgent)) return 'Chrome';
  if (/Safari\//i.test(userAgent)) return 'Safari';
  return 'Device unknown';
}

async function Sessions({ searchParams }: { searchParams: SearchParams }) {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');

  const { cursor } = await searchParams;
  if (cursor !== undefined && (typeof cursor !== 'string' || cursor.length === 0)) {
    redirect('/profile/sessions');
  }

  const { result, status } = await listMySessions(access, cursor);
  if (status === 401) redirect('/sign-in?expired=1');

  if (!result) {
    if (status === 403) return <p role="alert">You do not have permission to view sessions.</p>;
    if (status === 400 && cursor) {
      return (
        <>
          <p role="alert">This page of sessions is unavailable.</p>
          <Link href="/profile/sessions" prefetch={false}>
            Back to first page
          </Link>
        </>
      );
    }
    return (
      <>
        <p role="alert">
          {status === 429
            ? 'Too many requests. Wait a moment and try again.'
            : 'Your sessions could not be loaded.'}
        </p>
        <a
          href={
            cursor ? '/profile/sessions?' + new URLSearchParams({ cursor }) : '/profile/sessions'
          }
        >
          Try again
        </a>
      </>
    );
  }

  const { page, sessions } = result;
  return (
    <>
      {sessions.length === 0 ? (
        <p>No sessions on this page.</p>
      ) : (
        <ul className="session-list">
          {sessions.map((session) => (
            <li key={session.id}>
              <strong>{sessionLabel(session.userAgent)}</strong>
              {session.current && <span className="session-current">Current session</span>}
              <div>
                Last active{' '}
                <time dateTime={session.lastSeenAt}>
                  {lastActive.format(new Date(session.lastSeenAt))} UTC
                </time>
              </div>
            </li>
          ))}
        </ul>
      )}
      {(cursor || (page.hasMore && page.nextCursor)) && (
        <nav className="session-pagination" aria-label="Session pages">
          {cursor && (
            <Link href="/profile/sessions" prefetch={false}>
              First page
            </Link>
          )}
          {page.hasMore && page.nextCursor && (
            <Link
              href={{ pathname: '/profile/sessions', query: { cursor: page.nextCursor } }}
              prefetch={false}
            >
              Next page
            </Link>
          )}
        </nav>
      )}
    </>
  );
}

export default function ActiveSessions({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AccountShell currentPage="sessions" title="Active sessions">
      <Suspense fallback={<p role="status">Loading sessions…</p>}>
        <Sessions searchParams={searchParams} />
      </Suspense>
    </AccountShell>
  );
}
