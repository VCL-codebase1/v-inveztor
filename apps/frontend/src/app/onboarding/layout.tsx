import type { ReactNode } from 'react';
import { requireDesignPreview } from '@/lib/design-preview';
import { ZurixChat } from '@/components/zurix/ZurixChat';

export default function OnboardingLayout({ children }: { children: ReactNode }) {
  requireDesignPreview();
  return (
    <>
      {children}
      <ZurixChat />
    </>
  );
}
