import { Logo } from "@/components/ui/Logo";
import { SignupForm } from "@/components/auth/SignupForm";

export default function SignupPage() {
  return (
    <div className="auth">
      <section className="auth__art">
        <Logo />
        <div>
          <p>One account. Every financing product.</p>
          <h1>
            Capital for every stage
            <br />
            of <span>your journey.</span>
          </h1>
          <p>
            Create one V-Inveztor login, verify your identity once, then pick the
            products you want to use.
          </p>
        </div>
        <p>© 2026 VethanCon Technologies Ltd</p>
        <div className="auth__curve" aria-hidden="true" />
      </section>
      <section className="auth__panel">
        <SignupForm />
      </section>
    </div>
  );
}
