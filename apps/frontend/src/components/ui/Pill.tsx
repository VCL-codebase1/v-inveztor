import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

type PillVariant = 'verified' | 'muted' | 'action';

const VARIANT_CLASSES: Record<PillVariant, string> = {
  verified:
    "bg-[#e1f5ea] text-[#0b6e4f] before:size-[0.45rem] before:rounded-full before:bg-brand before:content-['']",
  muted: 'border border-brand-bar/25 bg-white/8 text-brand-bar',
  action: 'cursor-pointer border-0 bg-brand text-[#04131a] hover:bg-[#12cba6]',
};

type Common = {
  children: ReactNode;
  variant?: PillVariant;
  className?: string;
};

export function Pill({
  children,
  variant = 'muted',
  className,
  ...props
}: Common & HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full px-[0.95rem] py-1.5 text-[0.78rem] font-semibold whitespace-nowrap',
        VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export function PillButton({
  children,
  variant = 'action',
  className,
  ...props
}: Common & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-[0.95rem] py-1.5 text-[0.78rem] font-semibold whitespace-nowrap',
        VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
