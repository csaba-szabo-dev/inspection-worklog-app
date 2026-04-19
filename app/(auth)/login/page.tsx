import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { redirectIfAuthenticated } from "@/lib/auth/guards";

export default async function LoginPage() {
  await redirectIfAuthenticated();

  return (
    <AuthShell title="Bejelentkezés" subtitle="Lépjen be az ellenőrzési felületre, és folytassa a rögzített munkát.">
      <LoginForm />
    </AuthShell>
  );
}
