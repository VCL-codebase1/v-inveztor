import Link from 'next/link';
import { ApplicationShell } from '../components/application-shell';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { ApiStatus } from '../features/platform/platform-status';

export default async function Home() {
  await connection();
  return (
    <ApplicationShell>
      <section aria-labelledby="home-heading">
        <h1 id="home-heading">V-Inveztor</h1>
        <p>A financing marketplace from VethanCon Technologies.</p>
        <Suspense fallback={<p role="status">Checking API connection…</p>}>
          <ApiStatus />
        </Suspense>
        <p>
          <Link href="/sign-in">Sign in</Link>
        </p>
      </section>
    </ApplicationShell>
  );
}
