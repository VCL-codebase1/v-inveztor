import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";

export function Logo({
  tagline = true,
  className,
}: {
  tagline?: boolean;
  className?: string;
}) {
  return (
    <Link
      href="/"
      className={cn("inline-flex w-fit flex-col gap-0.5 no-underline", className)}
      aria-label="V-Inveztor home"
    >
      <Image
        src="/images/logo.png"
        alt="V-Inveztor"
        width={180}
        height={25}
        preload
        className="h-auto w-[clamp(7.4rem,14vw,10.6rem)]"
      />
      {tagline ? (
        <span className="text-[0.5rem] font-medium tracking-[0.08em] text-text-muted uppercase">
          Funding &amp; financing marketplace
        </span>
      ) : null}
    </Link>
  );
}
