import { AuthShell } from "@/components/auth/AuthShell";
import { SignupForm } from "@/components/auth/SignupForm";

export default function LoginPage() {
  return (
    <AuthShell description="Sign in to your V-Inveztor login, then continue with the products you use.">
      <SignupForm initialMode="signin" />
    </AuthShell>
  );
}
