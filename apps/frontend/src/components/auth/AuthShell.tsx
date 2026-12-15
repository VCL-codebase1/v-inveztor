import { Logo } from "@/components/ui/Logo";
import type { ReactNode } from "react";

export function AuthShell({
  children,
  description = "Create one V-Inveztor login, verify your identity once, then pick the products you want to use.",
}: {
  children: ReactNode;
  description?: string;
}) {
  return (
    <div className="auth">
      <section className="auth__art">
        <Logo />
        <div className="auth__copy">
          <p className="auth__kicker">One account. Every financing product.</p>
          <h1>
            Capital for every stage
            <br />
            of <span>your journey.</span>
          </h1>
          <p className="auth__lede">{description}</p>
        </div>
        <p className="auth__legal">© 2026 VethanCon Technologies Ltd</p>
      </section>

      <div className="auth__eclipse" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/auth/authEclipse.svg"
          alt=""
          className="auth__eclipse-img"
        />
      </div>

      <section className="auth__panel">{children}</section>
    </div>
  );
}