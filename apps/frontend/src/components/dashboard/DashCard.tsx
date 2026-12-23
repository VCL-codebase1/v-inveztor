import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

const OUTER_CLASS =
  /^(?:(?:sm|md|lg|xl|max-sm|max-md|max-lg):)?(?:m[trblxyse]?-|opacity-)/;

function splitCardClasses(className?: string) {
  if (!className) return { outer: undefined, inner: undefined };

  const parts = className.split(/\s+/).filter(Boolean);
  const outer = parts.filter((part) => OUTER_CLASS.test(part)).join(" ");
  const inner = parts.filter((part) => !OUTER_CLASS.test(part)).join(" ");

  return {
    outer: outer || undefined,
    inner: inner || undefined,
  };
}

/**
 * Thick slanted accent line (3.83px, #4DB69D fading to transparent by 40% of
 * its length). It starts on the card's top edge, right of centre, and leans
 * down-left across the card; the card's `overflow-hidden` trims the rest.
 */
function SlantedBeam() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-[62%] z-0 h-[150%] w-[3.83px] origin-top rotate-[24deg] bg-[linear-gradient(180deg,#4DB69D_0%,rgba(77,182,157,0)_40%)]"
    />
  );
}

export function DashCard({
  children,
  className,
  beam = true,
  glow = false,
  ...props
}: HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  beam?: boolean;
  /** Soft blue halo under the card (used by the first card below the greeting). */
  glow?: boolean;
}) {
  const { outer, inner } = splitCardClasses(className);

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[0.95rem] border border-[rgba(45,118,168,0.38)] bg-[linear-gradient(180deg,rgba(13,38,74,0.86)_0%,rgba(9,27,56,0.92)_100%)] px-4 py-4 backdrop-blur-[12px] sm:px-[1.4rem] sm:py-5",
        glow && "shadow-[0px_3px_24px_0px_#05ACFA6B]",
        outer,
      )}
      {...props}
    >
      {beam ? <SlantedBeam /> : null}
      <div className={cn("relative z-1", inner)}>{children}</div>
    </div>
  );
}
