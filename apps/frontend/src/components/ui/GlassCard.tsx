import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export function GlassCard({
  children,
  className,
  strong = false,
  ...props
}: HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  strong?: boolean;
}) {
  return (
    <div className={cn("vi-glass", strong && "vi-glass--strong", className)} {...props}>
      {children}
    </div>
  );
}
