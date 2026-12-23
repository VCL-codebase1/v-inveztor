import type { ReactNode } from 'react';
import { requireDesignPreview } from '@/lib/design-preview';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { ZurixChat } from '@/components/zurix/ZurixChat';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  requireDesignPreview();
  return (
    <>
      <DashboardShell>{children}</DashboardShell>
      <ZurixChat />
    </>
  );
}
