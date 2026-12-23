import type { ReactNode } from 'react';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';

export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        className="absolute top-[-3rem] left-4 z-80 bg-white px-3 py-2 text-black focus:top-2.5"
        href="#main"
      >
        Skip to content
      </a>
      <Header />
      <main id="main">{children}</main>
      <Footer />
    </>
  );
}
