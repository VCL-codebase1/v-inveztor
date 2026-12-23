import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function SectionHeading({
  kicker,
  title,
  description,
  align = "left",
  className,
}: {
  kicker?: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <div className={cn(align === "center" && "text-center", className)}>
      {kicker ? <p className="type-eyebrow type-muted">{kicker}</p> : null}
      <h2 className="type-display">{title}</h2>
      {description ? <div className="type-body type-muted">{description}</div> : null}
    </div>
  );
}
