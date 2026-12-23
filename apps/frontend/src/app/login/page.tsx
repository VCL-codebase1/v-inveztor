import { AuthShell } from "@/components/auth/AuthShell";
import { SignupForm } from "@/components/auth/SignupForm";

export default function LoginPage() {
  return (
    <AuthShell>
      <SignupForm initialMode="signin" />
    </AuthShell>
  );
}
