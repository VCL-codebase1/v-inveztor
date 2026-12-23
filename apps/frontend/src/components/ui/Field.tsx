import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  ReactNode,
} from "react";
import { cn } from "@/lib/cn";

type Tone = "default" | "dashboard";

const CONTROL_BASE =
  "w-full min-h-11 px-3.5 py-2.5 text-sm outline-none focus:outline-2 focus:outline-brand-bar focus:outline-offset-px";

const CONTROL_TONE: Record<Tone, string> = {
  default:
    "rounded-[var(--radius-input)] border border-solid border-[#1f8f86] bg-[#0d2138] text-white placeholder:text-text-muted/70",
  dashboard:
    "rounded-[var(--radius-input)] border border-[rgba(45,118,168,0.45)] bg-[#12294d] text-white placeholder:text-text-muted/70",
};

export function Field({
  label,
  error,
  children,
  className,
  labelClassName,
}: {
  label: string;
  error?: string;
  children: ReactNode;
  className?: string;
  labelClassName?: string;
}) {
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      <span className={cn("text-sm font-medium text-white", labelClassName)}>
        {label}
      </span>
      {children}
      {error ? <span className="text-xs text-danger">{error}</span> : null}
    </label>
  );
}

export function Input({
  className,
  tone = "default",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { tone?: Tone }) {
  return <input className={cn(CONTROL_BASE, CONTROL_TONE[tone], className)} {...props} />;
}

export function Select({
  children,
  className,
  tone = "default",
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & {
  children: ReactNode;
  tone?: Tone;
}) {
  return (
    <select
      className={cn(
        CONTROL_BASE,
        CONTROL_TONE[tone],
        "appearance-none bg-[length:0.35rem_0.35rem] bg-no-repeat pr-8",
        "[background-image:linear-gradient(45deg,transparent_50%,#acbdc8_50%),linear-gradient(135deg,#acbdc8_50%,transparent_50%)]",
        "[background-position:calc(100%-1.05rem)_50%,calc(100%-0.72rem)_50%]",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function FieldError({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <span className={cn("text-xs text-danger", className)}>{children}</span>;
}
