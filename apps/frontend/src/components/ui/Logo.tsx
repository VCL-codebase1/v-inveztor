import Image from "next/image";
import Link from "next/link";

export function Logo({ tagline = true }: { tagline?: boolean }) {
  return (
    <Link href="/" className="vi-logo" aria-label="V-Inveztor home">
      <Image
        src="/images/logo.png"
        alt="V-Inveztor"
        width={180}
        height={25}
        priority
      />
      {tagline ? (
        <span className="vi-logo__tag">Funding &amp; financing marketplace</span>
      ) : null}
    </Link>
  );
}
