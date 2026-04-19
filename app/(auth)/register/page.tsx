import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";
import { redirectIfAuthenticated } from "@/lib/auth/guards";

export default async function RegisterPage() {
  await redirectIfAuthenticated();

  return (
    <AuthShell
      title="Fiók létrehozása"
      subtitle="Kezdje el biztonságosan kezelni az ellenőrzési űrlapokat felhasználónkénti előzményekkel és PDF exporttal."
    >
      <RegisterForm />
    </AuthShell>
  );
}
