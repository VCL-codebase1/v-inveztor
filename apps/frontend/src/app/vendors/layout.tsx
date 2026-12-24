import type { ReactNode } from 'react';
import { requireDesignPreview } from '@/lib/design-preview';
import { VendorShell } from '@/components/vendor/VendorShell';
import { ZurixChat } from '@/components/zurix/ZurixChat';

export default function VendorsLayout({ children }: { children: ReactNode }) {
  requireDesignPreview();
  return (
    <>
      <VendorShell>{children}</VendorShell>
      <ZurixChat placement="portal" />
    </>
  );
}
