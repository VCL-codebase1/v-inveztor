import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { z } from 'zod';
import { AccountShell } from '../../../features/identity/account-shell';
import { getVerificationSubmission } from '../../../features/verification/queries';
import {
  verificationStatusLabels,
  verificationTypeLabels,
} from '../../../features/verification/verification-labels';
import { readSession } from '../../../lib/session';

export const metadata: Metadata = { title: 'Verification details | V-Inveztor' };

type Props = { params: Promise<{ submissionId: string }> };
const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' });

async function SubmissionDetails({ params }: Props) {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');

  const { submissionId } = await params;
  if (!z.uuid().safeParse(submissionId).success) {
    return <p role="alert">Verification submission unavailable.</p>;
  }

  const { result, status } = await getVerificationSubmission(access, submissionId);
  if (status === 401) redirect('/sign-in?expired=1');
  if (status === 400 || status === 404)
    return <p role="alert">Verification submission unavailable.</p>;
  if (status === 403) {
    return <p role="alert">You do not have permission to view verification submissions.</p>;
  }
  if (!result) {
    return (
      <>
        <p role="alert">
          {status === 429
            ? 'Too many requests. Wait a moment and try again.'
            : 'Verification details could not be loaded.'}
        </p>
        <a href={`/verification/${submissionId}`}>Try again</a>
      </>
    );
  }

  const { documentIds, reasonCode, reviewReason } = result;
  return (
    <section className="organization-details" aria-labelledby="verification-type">
      <h2 id="verification-type">{verificationTypeLabels[result.verificationType]} verification</h2>
      <dl>
        <dt>Status</dt>
        <dd>{verificationStatusLabels[result.status]}</dd>
        <dt>Subject</dt>
        <dd>{result.subjectType === 'user' ? 'Personal' : 'Organization'}</dd>
        {result.subjectType === 'organization' && (
          <>
            <dt>Organization reference</dt>
            <dd>{result.subjectId}</dd>
          </>
        )}
        <dt>Submission reference</dt>
        <dd>{result.id}</dd>
        <dt>Submitted</dt>
        <dd>
          <time dateTime={result.createdAt}>{date.format(new Date(result.createdAt))}</time>
        </dd>
        <dt>Last updated</dt>
        <dd>
          <time dateTime={result.updatedAt}>{date.format(new Date(result.updatedAt))}</time>
        </dd>
        {reviewReason && (
          <>
            <dt>Review reason</dt>
            <dd>{reviewReason}</dd>
          </>
        )}
        {reasonCode && (
          <>
            <dt>Reason code</dt>
            <dd>{reasonCode}</dd>
          </>
        )}
      </dl>

      <h3>Document references</h3>
      {documentIds?.length ? (
        <ul>
          {documentIds.map((id) => (
            <li key={id}>{id}</li>
          ))}
        </ul>
      ) : (
        <p>No document references are available for this submission.</p>
      )}
    </section>
  );
}

export default function VerificationDetails(props: Props) {
  return (
    <AccountShell currentPage="verification-details" title="Verification details">
      <Link href="/verification" prefetch={false}>
        Back to verification submissions
      </Link>
      <Suspense fallback={<p role="status">Loading verification details…</p>}>
        <SubmissionDetails {...props} />
      </Suspense>
    </AccountShell>
  );
}
