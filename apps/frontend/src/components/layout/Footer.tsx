import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Logo } from "@/components/ui/Logo";

const columns = [
  {
    title: "Financing",
    links: [
      ["Business Financing", "/financing-solutions"],
      ["Personal Financing", "/financing-solutions"],
      ["Asset Financing", "/financing-solutions"],
      ["Venture Funds", "/venture-funds"],
      ["CreditCheck", "/creditcheck"],
    ],
  },
  {
    title: "Company",
    links: [
      ["About Us", "/resources"],
      ["Our Technology", "/resources"],
      ["Partnerships", "/resources"],
      ["Careers", "/resources"],
      ["Contact Us", "/resources"],
    ],
  },
  {
    title: "Legal & support",
    links: [
      ["Privacy Policy", "/privacy"],
      ["Terms & Conditions", "/terms"],
      ["Risk Disclosure", "/risk"],
      ["Complaints Management", "/complaints"],
      ["Help Centre", "/help"],
    ],
  },
] as const;

export function Footer() {
  return (
    <footer className="bg-footer pt-[clamp(2.5rem,5vw,4rem)]">
      <Container className="grid grid-cols-[1.35fr_repeat(3,minmax(0,0.85fr))] gap-x-6 gap-y-8 pb-8 max-nav:grid-cols-2 max-md:grid-cols-1">
        <div>
          <Logo />
          <p className="mt-3.5 max-w-64 text-[0.9rem] leading-snug text-text-muted">
            Connecting Capital. Financing Growth. Unlocking Opportunities.
          </p>
        </div>
        {columns.map((column) => (
          <div key={column.title}>
            <h2 className="mb-3 text-[0.95rem] font-bold">{column.title}</h2>
            <ul className="grid gap-0.5">
              {column.links.map(([label, href]) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="inline-flex min-h-11 items-center text-[0.9rem] text-text-soft no-underline hover:text-white"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Container>
      <Container className="flex justify-between gap-4 border-t border-text-muted/28 py-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-[0.82rem] text-text-muted max-md:flex-col">
        <p>© 2026 VethanCon Technologies Ltd. All rights reserved.</p>
        <p>A product of VethanCon Technologies Ltd</p>
      </Container>
    </footer>
  );
}
