import { Suspense } from 'react';
import { requireDesignPreview } from '@/lib/design-preview';
import { LpoShell } from '@/components/lpo/Shell';
import './lpo.css';
import './financier.css';
export const metadata = { title: 'LPO Financing | V-Inveztor' };
export default function Layout({ children }: { children: React.ReactNode }) {
  requireDesignPreview();
  return (
    <Suspense fallback={<p>Loading LPO Financing…</p>}>
      <LpoShell>{children}</LpoShell>
    </Suspense>
  );
}
