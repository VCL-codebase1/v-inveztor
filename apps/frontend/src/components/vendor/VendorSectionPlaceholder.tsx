import Link from "next/link";

/** Shown for vendor sections whose UI hasn't been ported from V1-TFP yet. */
export function VendorSectionPlaceholder({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-115 w-full flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-xs select-none sm:p-14 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0D22421F] text-[#0D2242] dark:bg-[#0D2242]/50 dark:text-[#4DB69D]">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      </div>
      <h2 className="font-jakarta text-lg font-bold text-[#0B1526] dark:text-white">
        {title} is being built
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[#64748B] dark:text-slate-400">
        {description}
      </p>
      <Link
        href="/vendors/dashboard"
        className="shadow-btn-glow mt-6 inline-flex h-11 items-center rounded-xl bg-portal-navy px-6 text-xs font-bold text-white no-underline transition-all hover:opacity-95 active:scale-[0.98]"
      >
        Back to dashboard
      </Link>
    </div>
  );
}
