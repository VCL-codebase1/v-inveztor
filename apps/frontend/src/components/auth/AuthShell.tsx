import { Logo } from "@/components/ui/Logo";
import { AUTH_COPY } from "@/lib/auth-copy";
import type { ReactNode } from "react";

export function AuthShell({
  children,
  description = AUTH_COPY.leftBody,
}: {
  children: ReactNode;
  description?: string;
}) {
  return (
    <div className="relative grid min-h-dvh grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] overflow-x-clip overflow-y-auto bg-[#071526] max-nav:grid-cols-1">
      <section className="relative z-2 flex min-h-dvh flex-col justify-between gap-8 px-[clamp(1rem,5vw,4.5rem)] pt-[max(1.25rem,env(safe-area-inset-top))] pb-[clamp(1.75rem,4vw,3rem)] max-nav:min-h-auto max-md:gap-4 max-md:pb-2">
        <Logo />
        <div className="flex flex-1 flex-col justify-center py-4 max-md:max-w-[34rem] max-md:py-2">
          <p className="text-sm font-medium text-white/92">{AUTH_COPY.leftEyebrow}</p>
          <h1 className="mt-2.5 max-w-[18ch] text-[clamp(1.85rem,4.2vw,3.45rem)] leading-[1.08] font-semibold tracking-[-0.05em] max-md:max-w-none">
            Capital for every stage
            <br />
            of <span className="text-brand">your journey.</span>
          </h1>
          <p className="mt-4 max-w-md text-md leading-normal text-white/86">{description}</p>
        </div>
        <p className="text-xs text-white/72 max-nav:hidden">{AUTH_COPY.copyright}</p>
      </section>

      <div
        className="pointer-events-none absolute inset-y-0 left-1/2 z-1 flex -translate-x-[82%] items-stretch max-md:opacity-35"
        aria-hidden="true"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/auth/AuthEclipse.svg"
          alt=""
          width={240}
          height={900}
          decoding="async"
          className="block h-full w-auto max-w-none max-nav:-translate-x-[5%] max-md:translate-x-[4%]"
        />
      </div>

      <section className="relative z-2 flex items-center justify-center px-[clamp(1rem,4vw,3rem)] py-[clamp(1.5rem,4vw,2.5rem)] max-md:items-start max-md:pt-2">
        {children}
      </section>
    </div>
  );
}
