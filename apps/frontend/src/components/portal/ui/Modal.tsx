"use client";

import { useEffect, useId, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  /** Max width in px on >= sm screens. */
  width?: number;
  children: ReactNode;
  /** Hide the default close (x) button. */
  hideClose?: boolean;
  /** Disable backdrop / Esc dismissal. */
  persistent?: boolean;
  className?: string;
  bodyClassName?: string;
  /**
   * `dialog` is the large rounded card used by the vendor onboarding flows
   * (Space Grotesk heading, no close button, light backdrop).
   */
  variant?: "default" | "dialog";
}

/**
 * Tailwind replacement for antd `Modal`.
 * Rendered inline (position: fixed) so it inherits the portal scope + dark mode.
 */
export function Modal({
  open,
  onClose,
  title,
  width = 520,
  children,
  hideClose = false,
  persistent = false,
  className,
  bodyClassName,
  variant = "default",
}: ModalProps) {
  const titleId = useId();
  const isDialog = variant === "dialog";

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !persistent) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, persistent, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6"
      role="presentation"
    >
      <div
        className={cn(
          "absolute inset-0",
          isDialog ? "bg-black/25" : "bg-slate-950/55 backdrop-blur-[2px]",
        )}
        onClick={persistent ? undefined : onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        style={{ maxWidth: width }}
        className={cn(
          "animate-portal-pop relative flex max-h-[92dvh] w-full flex-col overflow-hidden bg-white dark:border dark:border-white/10 dark:bg-slate-900",
          isDialog
            ? "rounded-t-[32px] shadow-[0_24px_60px_-12px_rgba(13,34,66,0.35)] sm:rounded-[40px]"
            : "rounded-t-3xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.3)] sm:rounded-3xl",
          className,
        )}
      >
        {(title || !hideClose) && (
          <div
            className={cn(
              "flex shrink-0 items-start justify-between gap-4 px-5 pt-5 pb-3 sm:px-7 sm:pt-6",
              isDialog && "px-6 pt-7 pb-0 sm:px-[31px] sm:pt-[30px]",
            )}
          >
            <div
              id={titleId}
              className={cn(
                "min-w-0 text-base font-bold text-[#0B1526] dark:text-white",
                isDialog && "font-grotesk text-[24px] leading-8 tracking-[-0.02em] text-[#1F1F1F] dark:text-white",
              )}
            >
              {title}
            </div>
            {!hideClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="-mt-1 -mr-1.5 flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            )}
          </div>
        )}
        <div
          className={cn(
            "custom-scrollbar min-h-0 flex-1 overflow-y-auto px-5 pb-5 sm:px-7 sm:pb-7",
            isDialog && "px-6 pt-2 pb-7 sm:px-[31px] sm:pb-[34px]",
            bodyClassName,
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

export interface ConfirmDialogProps {
  open: boolean;
  title: ReactNode;
  description?: ReactNode;
  okText?: string;
  cancelText?: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/** Replacement for antd `Popconfirm` (centered so sidebars can't clip it). */
export function ConfirmDialog({
  open,
  title,
  description,
  okText = "Confirm",
  cancelText = "Cancel",
  danger = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} onClose={onClose} title={title} width={400} hideClose>
      <div className="space-y-5">
        {description && (
          <p className="text-sm leading-relaxed text-[#64748B] dark:text-slate-400">
            {description}
          </p>
        )}
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#334155] transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={cn(
              "cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold text-white transition-colors",
              danger
                ? "bg-[#EF4444] hover:bg-[#DC2626]"
                : "bg-[#0D2242] hover:bg-[#16305C]",
            )}
          >
            {okText}
          </button>
        </div>
      </div>
    </Modal>
  );
}
