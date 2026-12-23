'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { DIALOG_INPUT, DialogField } from '@/components/portal/ui/dialog';
import { cn } from '@/lib/cn';

/** Field height used by the long "Add a principal" form (the lookup step keeps the taller default). */
export const FORM_INPUT = 'h-[52px] pl-4 sm:h-[56px]';

/** Stacked up/down caret used on the number and select fields. */
export function SpinGlyph({ className }: { className?: string }) {
  return (
    <svg className={className} width="20" height="28" viewBox="0 0 27 38" fill="none" aria-hidden>
      <path
        d="M13.5 1.5 25 16H2L13.5 1.5Z"
        fill="#0A0A0A"
        stroke="#0A0A0A"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M13.5 36.5 2 22h23L13.5 36.5Z"
        fill="#0A0A0A"
        stroke="#0A0A0A"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 14 14" fill="none" aria-hidden>
      <path
        d="m2.5 7.3 3 3L11.5 3.8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Custom dropdown that matches the design: grey field, white list with the chosen row in navy. */
export function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: ReactNode;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  return (
    <DialogField label={label} htmlFor={id}>
      <div ref={wrapRef} className="relative">
        <button
          id={id}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className={cn(
            DIALOG_INPUT,
            FORM_INPUT,
            'flex cursor-pointer items-center justify-between pr-4 text-left',
          )}
        >
          <span className="truncate">{value}</span>
          <SpinGlyph className="shrink-0" />
        </button>

        {open && (
          <ul
            role="listbox"
            className="absolute top-0 left-0 z-20 w-full rounded-[11px] border border-[#2F3548] bg-white p-[7px] shadow-[0_12px_30px_-8px_rgba(13,34,66,0.35)]"
          >
            {options.map((option) => {
              const selected = option === value;
              return (
                <li key={option} role="option" aria-selected={selected}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(option);
                      setOpen(false);
                    }}
                    className={cn(
                      'flex min-h-9 w-full cursor-pointer items-center rounded-[7px] pr-3 pl-2 text-left text-[15px] font-medium',
                      selected ? 'bg-[#0E213F] text-white' : 'text-[#0B1526] hover:bg-[#F1F4FB]',
                    )}
                  >
                    <span className="inline-flex w-[26px] shrink-0 justify-start">
                      {selected && <CheckGlyph />}
                    </span>
                    {option}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </DialogField>
  );
}

/** Dashed "Choose File / No file selected" row used for every proof-of-trade document. */
export function FileRow({
  label,
  file,
  onChange,
}: {
  label: string;
  file: File | null;
  onChange: (file: File | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <DialogField label={label}>
      <div className="flex min-h-[56px] flex-wrap items-center gap-x-4 gap-y-2 rounded-[10px] border border-dashed border-[#2F3548] px-4 py-2.5">
        <input
          ref={inputRef}
          type="file"
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => onChange(e.target.files?.[0] ?? null)}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="h-[30px] shrink-0 cursor-pointer rounded-[4px] border border-[#D5D8DE] bg-white px-5 text-[14px] text-[#0B1526] shadow-[0_1px_2px_rgba(0,0,0,0.08)] hover:bg-[#F7F8FA]"
        >
          Choose File
        </button>
        <span className="min-w-0 flex-1 truncate text-[14px] text-[#0B1526] dark:text-slate-200">
          {file ? file.name : 'No file selected'}
        </span>
      </div>
    </DialogField>
  );
}
