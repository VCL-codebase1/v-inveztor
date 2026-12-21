import Image from "next/image";
import Link from "next/link";

/**
 * IDF product mark used in the portal sidebar + mobile top bar.
 * The portals live under the IDF product, so they carry the IDF logo rather
 * than the V-Inveztor marketplace logo.
 */
export function PortalBrand({ href = "/vendors/dashboard" }: { href?: string }) {
  return (
    <Link
      href={href}
      aria-label="IDF dashboard"
      className="inline-flex items-center justify-center rounded-[0.55rem] bg-white px-2.5 py-1.5 no-underline"
    >
      <Image
        src="/images/products/idf-logo.png"
        alt="I/DF"
        width={80}
        height={24}
        priority
        className="h-6 w-auto"
      />
    </Link>
  );
}
