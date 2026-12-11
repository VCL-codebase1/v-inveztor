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
    <footer className="site-footer">
      <Container className="site-footer__grid">
        <div className="site-footer__brand">
          <Logo />
          <p>Connecting Capital. Financing Growth. Unlocking Opportunities.</p>
        </div>
        {columns.map((column) => (
          <div key={column.title}>
            <h2>{column.title}</h2>
            <ul>
              {column.links.map(([label, href]) => (
                <li key={label}>
                  <Link href={href}>{label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Container>
      <Container className="site-footer__legal">
        <p>© 2026 VethanCon Technologies Ltd. All rights reserved.</p>
        <p>A product of VethanCon Technologies Ltd</p>
      </Container>
    </footer>
  );
}
