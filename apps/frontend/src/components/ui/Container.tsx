import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Container({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div
      className={cn(
        "mx-auto w-[min(100%-var(--gutter)*2,var(--container-wide))]",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
