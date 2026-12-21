"use client";

import React, { useState, useEffect, useRef } from "react";

export interface DropdownOption {
  label: string;
  value: string;
}

interface GradientDropdownProps {
  value: string;
  placeholder?: string;
  options: DropdownOption[];
  onChange: (val: string) => void;
}

export function GradientDropdown({
  value,
  placeholder = "Select an option...",
  options,
  onChange,
}: GradientDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  const selectedOption = options.find((o) => o.value === value);

  return (
    <div className="relative" ref={containerRef}>
      <div
        className="p-[1.2px] rounded-xl bg-[#CBD5E5] focus-within:bg-[#0D2242]
          focus-within:shadow-[0_10px_25px_-3px_rgba(13,34,66,0.30),0_4px_12px_rgba(13,34,66,0.16)]
          transition-all"
      >
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="w-full h-10 px-3.5 rounded-[10.8px] bg-[#F1F2F4] dark:bg-slate-800/90
            text-xs font-semibold text-[#0B1526] dark:text-slate-100 flex items-center
            justify-between cursor-pointer focus:outline-none"
        >
          <span className="truncate">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <span className="flex flex-col items-center justify-center text-[#0B1526] dark:text-slate-300 ml-2 leading-none">
            <svg
              width="8"
              height="5"
              viewBox="0 0 10 6"
              fill="currentColor"
              className="mb-0.5"
            >
              <path d="M5 0L10 6H0L5 0Z" />
            </svg>
            <svg width="8" height="5" viewBox="0 0 10 6" fill="currentColor">
              <path d="M5 6L0 0H10L5 6Z" />
            </svg>
          </span>
        </button>
      </div>

      {open && (
        <div
          className="absolute left-0 right-0 top-[calc(100%+4px)] z-50 rounded-xl
            bg-white dark:bg-slate-900 border border-[#0D2242] dark:border-[#0D2242]
            shadow-xl p-1.5 space-y-0.5 max-h-56 overflow-y-auto custom-scrollbar"
        >
          {options.map((opt) => {
            const isSelected = value === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full px-3 py-1.5 rounded-lg text-left text-xs
                  flex items-center gap-2 transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-portal-navy text-white font-semibold"
                      : "text-[#0B1526] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium"
                  }`}
              >
                <span className="w-3.5 inline-flex items-center justify-center shrink-0">
                  {isSelected && (
                    <svg
                      width="11"
                      height="11"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </span>
                <span className="truncate">{opt.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
