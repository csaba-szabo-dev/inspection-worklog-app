import Link from "next/link";

import { AuthShell } from "@/components/auth/auth-shell";
import { AuthServiceError, verifyEmailAddress } from "@/lib/services/auth-service";

type VerifyEmailPageProps = {
  searchParams: Promise<{
    token?: string;
  }>;
};

export default async function VerifyEmailPage({ searchParams }: VerifyEmailPageProps) {
  const { token } = await searchParams;

  if (!token) {
    return (
      <AuthShell
        title="Hiányzó megerősítő link"
        subtitle="A megerősítéshez érvényes linkre van szükség."
      >
        <div className="space-y-5">
          <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-danger">
            A megerősítő token hiányzik a linkből.
          </p>
          <Link
            href="/login"
            className="inline-flex rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-white transition hover:bg-accentDark"
          >
            Vissza a bejelentkezéshez
          </Link>
        </div>
      </AuthShell>
    );
  }

  try {
    await verifyEmailAddress({ token });

    return (
      <AuthShell
        title="E-mail-cím megerősítve"
        subtitle="A fiók aktiválása megtörtént, most már bejelentkezhet."
      >
        <div className="space-y-5">
          <p className="rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
            Az e-mail-cím megerősítése sikeres volt.
          </p>
          <Link
            href="/login?verified=1"
            className="inline-flex rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-white transition hover:bg-accentDark"
          >
            Tovább a bejelentkezéshez
          </Link>
        </div>
      </AuthShell>
    );
  } catch (error) {
    const message =
      error instanceof AuthServiceError ? error.message : "A megerősítés nem sikerült.";

    return (
      <AuthShell title="A megerősítés sikertelen" subtitle="A link lejárhatott vagy már nem érvényes.">
        <div className="space-y-5">
          <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-danger">{message}</p>
          <Link
            href="/verify-email/sent"
            className="inline-flex rounded-xl border border-accent px-4 py-3 text-sm font-semibold text-accent transition hover:bg-accent hover:text-white"
          >
            Új megerősítő e-mail kérése
          </Link>
        </div>
      </AuthShell>
    );
  }
}
