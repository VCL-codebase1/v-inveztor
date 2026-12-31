import type { ReactNode } from 'react';
import { requireDesignPreview } from '@/lib/design-preview';
import { PrincipalShell } from '@/components/principal/PrincipalShell';
import { ZurixChat } from '@/components/zurix/ZurixChat';

export default function PrincipalsLayout({ children }: { children: ReactNode }) {
  requireDesignPreview();
  return (
    <>
      <PrincipalShell>{children}</PrincipalShell>
      <ZurixChat placement="portal" />
    </>
  );
}
