"use client";

import { usePathname } from "next/navigation";
import { dismiss, useToasts, type ToastKind } from "@/lib/portal/toast";
import { cn } from "@/lib/cn";

const KIND_STYLES: Record<Exclude<ToastKind, "success">, { dot: string; ring: string }> = {
  info: { dot: "bg-[#0D2242]", ring: "border-[#D5DEEC] dark:border-[#1B3A63]/50" },
  warning: { dot: "bg-amber-500", ring: "border-amber-200 dark:border-amber-900/50" },
  error: { dot: "bg-rose-500", ring: "border-rose-200 dark:border-rose-900/50" },
};

/** Portal pages reserve the 256px sidebar, so centered toasts follow the content area. */
const PORTAL_PREFIXES = ["/vendors"];

export function Toaster() {
  const toasts = useToasts();
  const pathname = usePathname() ?? "";
  const inPortal = PORTAL_PREFIXES.some((p) => pathname.startsWith(p));

  const success = toasts.filter((t) => t.kind === "success");
  const others = toasts.filter((t) => t.kind !== "success");

  return (
    <>
      {/* Success: green pill, bottom centre */}
      <div
        className={cn(
          "pointer-events-none fixed inset-x-0 bottom-12 z-[100] flex flex-col items-center gap-2 px-4 sm:bottom-16",
          inPortal && "lg:pl-64",
        )}
        aria-live="polite"
      >
        {success.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => dismiss(t.id)}
            className="animate-portal-pop pointer-events-auto flex h-[46px] max-w-md cursor-pointer items-center rounded-[10px] bg-[#009951] px-[14px] text-[14.5px] font-semibold text-white shadow-[0_0_22px_rgba(120,190,255,0.5)]"
          >
            {t.message}
          </button>
        ))}
      </div>

      <div
        className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4"
        aria-live="polite"
      >
        {others.map((t) => {
          const style = KIND_STYLES[t.kind as Exclude<ToastKind, "success">];
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => dismiss(t.id)}
              className={cn(
                "animate-portal-pop pointer-events-auto flex max-w-md cursor-pointer items-start gap-2.5 rounded-xl border bg-white px-4 py-3 text-left text-xs font-medium text-[#0B1526] shadow-lg sm:text-sm dark:bg-slate-800 dark:text-white",
                style.ring,
              )}
            >
              <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", style.dot)} />
              <span>{t.message}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}
