import type { ReactNode } from 'react';
import { VendorShell } from '@/components/vendor/VendorShell';
import { ZurixChat } from '@/components/zurix/ZurixChat';

export default function VendorsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <VendorShell>{children}</VendorShell>
      <ZurixChat placement="portal" />
    </>
  );
}
