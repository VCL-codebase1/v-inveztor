import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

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
    <div
      className={cn(
        'rounded-2xl border border-glass-border bg-glass shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-[1.125rem]',
        strong && 'bg-glass-strong',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
