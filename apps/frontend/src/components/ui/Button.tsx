import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "accent" | "secondary" | "ghost" | "light" | "dark";
type Size = "sm" | "md" | "lg";
type Rounded = "none" | "sm" | "md" | "lg" | "xl" | "full" | "cta" | "input";

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    "bg-brand-bar text-text-on-brand shadow-[0_0.5rem_1.25rem_rgba(77,182,157,0.22)] hover:bg-[#5ec4ab]",
  accent:
    "bg-brand text-[#04131a] shadow-[0_0.5rem_1.5rem_rgba(0,190,155,0.28)] hover:bg-[#12cba6]",
  secondary:
    "border-white/70 bg-transparent text-white hover:border-white hover:bg-white/6",
  ghost: "border-line bg-transparent text-white",
  light: "bg-white text-brand",
  dark: "border-white/18 bg-[rgba(8,16,24,0.55)] text-white",
};

const SIZE_CLASSES: Record<Size, string> = {
  sm: "min-h-[2.35rem] px-4 py-[0.55rem] text-xs",
  md: "min-h-[2.65rem] px-[1.2rem] py-[0.7rem] text-md",
  lg: "min-h-[3.15rem] px-[1.45rem] py-[0.85rem] text-md",
};

const ROUNDED_CLASSES: Record<Rounded, string> = {
  none: "rounded-none",
  sm: "rounded-[var(--radius-sm)]",
  md: "rounded-[var(--radius-cta)]",
  lg: "rounded-[var(--radius-lg)]",
  xl: "rounded-[var(--radius-xl)]",
  full: "rounded-full",
  cta: "rounded-[var(--radius-cta)]",
  input: "rounded-[var(--radius-input)]",
};

type Common = {
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  rounded?: Rounded;
  arrow?: boolean;
  block?: boolean;
  className?: string;
};

type ButtonAsButton = Common &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined;
  };

type ButtonAsLink = Common & {
  href: string;
};

export function Button(props: ButtonAsButton | ButtonAsLink) {
  const {
    children,
    variant = "primary",
    size = "md",
    rounded = "full",
    arrow = false,
    block = false,
    className,
  } = props;

  const classes = cn(
    "inline-flex cursor-pointer items-center justify-center gap-1.5 border border-transparent font-bold leading-none no-underline whitespace-nowrap transition duration-180 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-px active:translate-y-0 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    ROUNDED_CLASSES[rounded],
    block && "w-full",
    className,
  );

  const content = (
    <>
      <span>{children}</span>
      {arrow ? (
        <span className="text-[0.95em] leading-none" aria-hidden="true">
          ↗
        </span>
      ) : null}
    </>
  );

  if ("href" in props && props.href) {
    return (
      <Link href={props.href} className={classes}>
        {content}
      </Link>
    );
  }

  const {
    type = "button",
    children: _children,
    variant: _variant,
    size: _size,
    rounded: _rounded,
    arrow: _arrow,
    block: _block,
    className: _className,
    ...rest
  } = props as ButtonAsButton;

  void _children;
  void _variant;
  void _size;
  void _rounded;
  void _arrow;
  void _block;
  void _className;

  return (
    <button type={type} className={classes} {...rest}>
      {content}
    </button>
  );
}
