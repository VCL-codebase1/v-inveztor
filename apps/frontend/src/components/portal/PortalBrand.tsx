import Image from 'next/image';
import Link from 'next/link';

/**
 * IDF product mark used in the portal sidebar + mobile top bar.
 * The portals live under the IDF product, so they carry the IDF logo rather
 * than the V-Inveztor marketplace logo.
 */
export function PortalBrand({ href = '/vendors/dashboard' }: { href?: string }) {
  return (
    <Link
      href={href}
      aria-label="IDF dashboard"
      className="inline-flex h-[38px] w-[107px] shrink-0 items-center justify-center rounded-[6px] bg-white no-underline"
    >
      <Image
        src="/images/products/idf-logo.png"
        alt="I/DF"
        width={80}
        height={24}
        priority
        className="h-5 w-[67px] object-contain"
      />
    </Link>
  );
}
