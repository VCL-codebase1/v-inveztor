import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { AccountShell } from '../../features/identity/account-shell';
import { listVerificationSubmissions } from '../../features/verification/queries';
import {
  verificationStatusLabels,
  verificationTypeLabels,
} from '../../features/verification/verification-labels';
import { readSession } from '../../lib/session';

export const metadata: Metadata = { title: 'Verification submissions | V-Inveztor' };

type Props = { searchParams: Promise<{ cursor?: string | string[] }> };
const path = '/verification';
const submissionDate = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' });

async function Submissions({ searchParams }: Props) {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');

  const { cursor } = await searchParams;
  if (cursor !== undefined && (typeof cursor !== 'string' || cursor.length === 0)) redirect(path);

  const { result, status } = await listVerificationSubmissions(access, cursor);
  if (status === 401) redirect('/sign-in?expired=1');
  if (status === 403) {
    return <p role="alert">You do not have permission to view verification submissions.</p>;
  }
  if (!result) {
    const invalidPage = status === 400 && Boolean(cursor);
    return (
      <>
        <p role="alert">
          {invalidPage
            ? 'This page of submissions is unavailable.'
            : status === 429
              ? 'Too many requests. Wait a moment and try again.'
              : 'Verification submissions could not be loaded.'}
        </p>
        <a href={cursor && !invalidPage ? path + '?' + new URLSearchParams({ cursor }) : path}>
          {invalidPage ? 'Back to first page' : 'Try again'}
        </a>
      </>
    );
  }

  const { submissions, page } = result;
  return (
    <>
      <nav className="organization-pagination" aria-label="Verification actions">
        <Link href="/verification/new" prefetch={false}>
          Submit personal verification
        </Link>
        <Link href="/verification/upload-intents" prefetch={false}>
          Create document upload intent
        </Link>
      </nav>
      {submissions.length === 0 ? (
        <p>
          {cursor ? 'No submissions on this page.' : 'You have no verification submissions yet.'}
        </p>
      ) : (
        <ul className="organization-list">
          {submissions.map((submission) => (
            <li key={submission.id}>
              <h2>
                <Link
                  href={`/verification/${submission.id}`}
                  prefetch={false}
                  aria-describedby={`submission-${submission.id}`}
                >
                  {verificationTypeLabels[submission.verificationType]} verification
                </Link>
              </h2>
              <p>
                {submission.subjectType === 'user' ? 'Personal' : 'Organization'} ·{' '}
                {verificationStatusLabels[submission.status]}
              </p>
              <p>
                Submitted{' '}
                <time dateTime={submission.createdAt}>
                  {submissionDate.format(new Date(submission.createdAt))}
                </time>
              </p>
              <p id={`submission-${submission.id}`}>Submission reference: {submission.id}</p>
              {submission.subjectType === 'organization' && (
                <p>Organization reference: {submission.subjectId}</p>
              )}
            </li>
          ))}
        </ul>
      )}
      {(cursor || (page.hasMore && page.nextCursor)) && (
        <nav className="organization-pagination" aria-label="Verification pages">
          {cursor && (
            <Link href={path} prefetch={false}>
              First page
            </Link>
          )}
          {page.hasMore && page.nextCursor && (
            <Link href={{ pathname: path, query: { cursor: page.nextCursor } }} prefetch={false}>
              Next page
            </Link>
          )}
        </nav>
      )}
    </>
  );
}

export default function Verification({ searchParams }: Props) {
  return (
    <AccountShell currentPage="verification" title="Verification submissions">
      <Suspense fallback={<p role="status">Loading verification submissions…</p>}>
        <Submissions searchParams={searchParams} />
      </Suspense>
    </AccountShell>
  );
}
