import type { ReactNode } from "react";
import { ZurixChat } from "@/components/zurix/ZurixChat";

export default function OnboardingLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <ZurixChat />
    </>
  );
}
