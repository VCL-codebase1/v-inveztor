"use client";

import { useState } from "react";
import { DashCard } from "@/components/dashboard/DashCard";
import { Pill, PillButton } from "@/components/ui/Pill";

export default function DashboardSessionsPage() {
  const [androidSignedOut, setAndroidSignedOut] = useState(false);

  return (
    <div className="flex flex-col gap-4.5">
      <div>
        <h1 className="text-[clamp(1.45rem,2.4vw,1.85rem)] leading-[1.15] font-semibold tracking-[-0.03em] text-white">
          Active sessions
        </h1>
        <p className="mt-1.5 text-[0.925rem] leading-snug text-white/80">
          Sign out any device you don&apos;t recognize
        </p>
      </div>

      <DashCard className="flex items-center justify-between gap-4 max-sm:flex-col max-sm:items-start">
        <div>
          <h2 className="text-[1.15rem] font-semibold text-white">This browser</h2>
          <p className="mt-1 text-[0.825rem] text-[#c5d0d8]/85">Last active: Active now</p>
        </div>
        <Pill variant="muted">This device</Pill>
      </DashCard>

      {!androidSignedOut ? (
        <DashCard className="flex items-center justify-between gap-4 max-sm:flex-col max-sm:items-start">
          <div>
            <h2 className="text-[1.15rem] font-semibold text-white">Chrome on Android</h2>
            <p className="mt-1 text-[0.825rem] text-[#c5d0d8]/85">Last active: 2 days ago</p>
          </div>
          <PillButton onClick={() => setAndroidSignedOut(true)}>Sign out device</PillButton>
        </DashCard>
      ) : null}
    </div>
  );
}
