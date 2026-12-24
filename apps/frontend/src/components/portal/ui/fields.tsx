'use client';

import type { InputHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Gradient-border wrapper + filled input: the field pattern used across portal forms. */
export const gradientBoxClass =
  'p-[1.2px] rounded-xl bg-[#CBD5E5] focus-within:bg-[#0D2242] focus-within:shadow-[0_10px_25px_-3px_rgba(13,34,66,0.30),0_4px_12px_rgba(13,34,66,0.16)] transition-all';

export const portalInputClass =
  'w-full h-11 sm:h-10 px-3.5 rounded-[10.8px] bg-[#F1F2F4] dark:bg-slate-800/90 text-xs font-semibold text-[#0B1526] dark:text-slate-100 placeholder:text-[#94A3B8] focus:outline-none';

export function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <label className="mb-1 block text-xs font-bold text-[#0B1526] dark:text-slate-200">
      {children}
    </label>
  );
}

export function GradientInput({
  label,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  return (
    <div>
      {label && <FieldLabel>{label}</FieldLabel>}
      <div className={gradientBoxClass}>
        <input {...props} className={cn(portalInputClass, className)} />
      </div>
    </div>
  );
}

export function PrimaryButton({
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={cn(
        'shadow-btn-glow h-11 cursor-pointer rounded-xl bg-portal-navy px-6 text-sm font-semibold text-white transition-all hover:opacity-95 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:h-[47px]',
        className,
      )}
    />
  );
}

export function OutlineButton({
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={cn(
        'shadow-btn-glow h-11 cursor-pointer rounded-xl border border-[#0D2242] bg-white px-5 text-sm font-semibold text-[#0D2242] transition-all hover:bg-[#EEF2F9]/60 active:scale-[0.98] sm:h-[47px] dark:border-[#4DB69D] dark:bg-slate-800 dark:text-[#4DB69D] dark:hover:bg-slate-700',
        className,
      )}
    />
  );
}
