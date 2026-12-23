'use client';

import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Shared building blocks for the large rounded vendor-portal dialogs. */

export const DIALOG_INPUT =
  'h-[62px] w-full rounded-[12px] border-[2.4px] border-[#222B45] bg-[#F4F4F4] pr-4 pl-[52px] text-[16.5px] font-medium text-[#0B1526] placeholder:font-normal placeholder:text-[#D6D6D6] focus:shadow-[0_8px_22px_-6px_rgba(13,34,66,0.35)] focus:outline-none dark:bg-slate-800 dark:text-white';

export const DIALOG_BTN =
  'h-[49px] w-[190px] cursor-pointer rounded-[14px] text-[15.5px] font-semibold transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60';

export const DIALOG_BTN_OUTLINE =
  'border border-[#0E213F] bg-white text-[#0E213F] shadow-[0_0_22px_rgba(120,190,255,0.4)] hover:bg-[#F4F8FD] dark:bg-slate-800 dark:text-white';

export const DIALOG_BTN_PRIMARY =
  'bg-[#0E213F] text-white shadow-[0_0_22px_rgba(120,190,255,0.4)] hover:bg-[#16305C]';

/** Dialog heading (Space Grotesk, matches the Modal `dialog` variant). */
export function DialogTitle({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn('block text-[28px] leading-10 font-semibold tracking-[-0.02em]', className)}
    >
      {children}
    </span>
  );
}

export function DialogField({
  label,
  htmlFor,
  children,
}: {
  label: ReactNode;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="mb-[7px] block text-[13.6px] leading-5 font-semibold text-[#0B1526] dark:text-slate-200"
      >
        {label}
      </label>
      {children}
    </div>
  );
}

export function DialogTextField({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  autoFocus,
  inputMode,
  maxLength,
  inputClassName,
  readOnly,
}: {
  label: ReactNode;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  type?: string;
  autoFocus?: boolean;
  inputMode?: 'text' | 'numeric' | 'tel' | 'email';
  maxLength?: number;
  inputClassName?: string;
  readOnly?: boolean;
}) {
  const id = useId();
  return (
    <DialogField label={label} htmlFor={id}>
      <input
        id={id}
        type={type}
        value={value}
        autoFocus={autoFocus}
        inputMode={inputMode}
        maxLength={maxLength}
        readOnly={readOnly}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(DIALOG_INPUT, inputClassName)}
      />
    </DialogField>
  );
}
