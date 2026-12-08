import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ApplicationShell } from '../components/application-shell';
import '../styles/globals.css';

export const metadata: Metadata = {
  title: 'V-Inveztor',
  description: 'VethanCon Technologies financing marketplace',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ApplicationShell>{children}</ApplicationShell>
      </body>
    </html>
  );
}
