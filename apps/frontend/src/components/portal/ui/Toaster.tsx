"use client";

import { dismiss, useToasts, type ToastKind } from "@/lib/portal/toast";
import { cn } from "@/lib/cn";

const KIND_STYLES: Record<ToastKind, { dot: string; ring: string }> = {
  success: { dot: "bg-emerald-500", ring: "border-emerald-200 dark:border-emerald-900/50" },
  info: { dot: "bg-[#0D2242]", ring: "border-[#D5DEEC] dark:border-[#1B3A63]/50" },
  warning: { dot: "bg-amber-500", ring: "border-amber-200 dark:border-amber-900/50" },
  error: { dot: "bg-rose-500", ring: "border-rose-200 dark:border-rose-900/50" },
};

export function Toaster() {
  const toasts = useToasts();

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => dismiss(t.id)}
          className={cn(
            "animate-portal-pop pointer-events-auto flex max-w-md cursor-pointer items-start gap-2.5 rounded-xl border bg-white px-4 py-3 text-left text-xs font-medium text-[#0B1526] shadow-lg sm:text-sm dark:bg-slate-800 dark:text-white",
            KIND_STYLES[t.kind].ring,
          )}
        >
          <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", KIND_STYLES[t.kind].dot)} />
          <span>{t.message}</span>
        </button>
      ))}
    </div>
  );
}
