import Link from "next/link";

import { AuthShell } from "@/components/auth/auth-shell";
import { ResendVerificationForm } from "@/components/auth/resend-verification-form";

type VerifyEmailSentPageProps = {
  searchParams: Promise<{
    email?: string;
    verifyUrl?: string;
  }>;
};

export default async function VerifyEmailSentPage({ searchParams }: VerifyEmailSentPageProps) {
  const { email, verifyUrl } = await searchParams;

  return (
    <AuthShell
      title="E-mail megerősítése szükséges"
      subtitle="A bejelentkezés előtt aktiválnia kell a fiókját."
    >
      <div className="space-y-5">
        <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-steel">
          Küldtünk egy megerősítő e-mailt
          {email ? (
            <>
              {" "}
              a <span className="font-medium text-ink">{email}</span> címre
            </>
          ) : null}
          . Nyissa meg az üzenetet, és kattintson a benne található linkre.
        </p>

        {verifyUrl ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <p className="font-medium">
              Fejlesztői mód: nincs beállítva valódi e-mail küldő szolgáltató, ezért a megerősítő link itt
              jelenik meg.
            </p>
            <a href={verifyUrl} className="mt-2 block break-all text-accent underline">
              {verifyUrl}
            </a>
          </div>
        ) : null}

        {email ? <ResendVerificationForm email={email} /> : null}

        <div className="flex flex-wrap gap-3">
          <Link
            href="/login"
            className="inline-flex rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-white transition hover:bg-accentDark"
          >
            Vissza a bejelentkezéshez
          </Link>
          <Link
            href="/register"
            className="inline-flex rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-ink transition hover:border-accent hover:text-accent"
          >
            Másik fiók regisztrálása
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}
