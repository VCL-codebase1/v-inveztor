import type { ReactNode } from 'react';

export function ApplicationShell({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="site-header">V-Inveztor</header>
      <main id="main-content" className="site-main" tabIndex={-1}>
        {children}
      </main>
      <footer className="site-footer">VethanCon Technologies</footer>
    </>
  );
}
