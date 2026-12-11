import { Logo } from "@/components/ui/Logo";
import { SignupForm } from "@/components/auth/SignupForm";

export default function LoginPage() {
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
            Sign in to your V-Inveztor login, then continue with the products you use.
          </p>
        </div>
        <p>© 2026 VethanCon Technologies Ltd</p>
        <div className="auth__curve" aria-hidden="true" />
      </section>
      <section className="auth__panel">
        <SignupForm initialMode="signin" />
      </section>
    </div>
  );
}
