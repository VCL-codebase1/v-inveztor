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

export function DashCard({
  children,
  className,
  beam = true,
  ...props
}: HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  beam?: boolean;
}) {
  const { outer, inner } = splitCardClasses(className);

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[0.95rem] border border-[rgba(45,118,168,0.38)] bg-[linear-gradient(180deg,rgba(13,38,74,0.86)_0%,rgba(9,27,56,0.92)_100%)] px-[1.4rem] py-5 backdrop-blur-[12px]",
        beam &&
          "before:pointer-events-none before:absolute before:inset-[-40%_25%_-40%_15%] before:bg-[linear-gradient(125deg,transparent_44%,rgba(0,190,155,0.38)_49.5%,rgba(77,182,157,0.14)_51%,transparent_56%)] before:content-['']",
        outer,
      )}
      {...props}
    >
      <div className={cn("relative z-1", inner)}>{children}</div>
    </div>
  );
}
