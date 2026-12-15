import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "light" | "dark";
type Size = "sm" | "md" | "lg";
type Rounded = "none" | "sm" | "md" | "lg" | "xl" | "full";

const ROUNDED_CLASSES: Record<Rounded, string> = {
  none: "rounded-none",
  sm: "rounded-sm",
  md: "rounded-md",
  lg: "rounded-lg",
  xl: "rounded-xl",
  full: "rounded-full",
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
    rounded,
    arrow = false,
    block = false,
    className,
  } = props;

  const classes = cn(
    "vi-btn",
    `vi-btn--${variant}`,
    `vi-btn--${size}`,
    rounded && `vi-btn--rounded-${rounded}`,
    block && "vi-btn--block",
    className,
  );

  const content = (
    <>
      <span>{children}</span>
      {arrow ? (
        <span className="vi-btn__arrow" aria-hidden="true">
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