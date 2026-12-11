import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "light" | "dark";
type Size = "sm" | "md" | "lg";

type Common = {
  children: ReactNode;
  variant?: Variant;
  size?: Size;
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
    arrow = false,
    block = false,
    className,
  } = props;

  const classes = cn(
    "vi-btn",
    `vi-btn--${variant}`,
    `vi-btn--${size}`,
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

  const buttonProps = props as ButtonAsButton;
  const {
    type = "button",
    children: _children,
    variant: _variant,
    size: _size,
    arrow: _arrow,
    block: _block,
    className: _className,
    ...rest
  } = buttonProps;
  void _children;
  void _variant;
  void _size;
  void _arrow;
  void _block;
  void _className;

  return (
    <button type={type} className={classes} {...rest}>
      {content}
    </button>
  );
}
