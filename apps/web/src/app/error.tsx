'use client';

export default function ErrorBoundary({ reset }: { reset: () => void }) {
  return (
    <section aria-labelledby="error-title">
      <h1 id="error-title">This page could not load</h1>
      <button type="button" onClick={() => reset()}>
        Try again
      </button>
    </section>
  );
}
